using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace SwainOffice.NativeHost
{
    internal static class Program
    {
#if APP_WORD
        private const string AppTitle = "swainOffice Word";
        private const string AppRoute = "/standalone/word";
#elif APP_EXCEL
        private const string AppTitle = "swainOffice Excel";
        private const string AppRoute = "/standalone/excel";
#else
        private const string AppTitle = "swainOffice PowerPoint";
        private const string AppRoute = "/standalone/ppt";
#endif

        private static string _runtimeDir;

        [System.Runtime.InteropServices.DllImport("kernel32.dll", SetLastError = true, CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
        private static extern IntPtr LoadLibrary(string lpFileName);

        [STAThread]
        private static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            try
            {
                _runtimeDir = ExtractEmbeddedRuntime();
                LoadLibrary(Path.Combine(_runtimeDir, "WebView2Loader.dll"));
                AppDomain.CurrentDomain.AssemblyResolve += OnAssemblyResolve;
                RunHostWindow();
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Unable to start " + AppTitle + ".\n\n" + ex.Message,
                    AppTitle,
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
            }
        }

        private static Assembly OnAssemblyResolve(object sender, ResolveEventArgs args)
        {
            string name = new AssemblyName(args.Name).Name + ".dll";
            string candidate = Path.Combine(_runtimeDir, name);
            if (File.Exists(candidate))
                return Assembly.LoadFrom(candidate);
            return null;
        }

        private static string ExtractEmbeddedRuntime()
        {
            Assembly asm = Assembly.GetExecutingAssembly();
            long zipLen = 0;
            using (Stream s = asm.GetManifestResourceStream("swainOffice.dist.zip"))
            {
                if (s == null) throw new InvalidOperationException("Missing embedded swainOffice.dist.zip.");
                zipLen = s.Length;
            }

            string baseDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "swainOffice",
                "runtime-" + zipLen
            );
            string distDir = Path.Combine(baseDir, "dist");
            string indexPath = Path.Combine(distDir, "index.html");
            string loaderPath = Path.Combine(baseDir, "WebView2Loader.dll");

            if (!File.Exists(indexPath) || !File.Exists(loaderPath))
            {
                Directory.CreateDirectory(baseDir);
                ExtractResource(asm, "swainOffice.WebView2.Core.dll", Path.Combine(baseDir, "Microsoft.Web.WebView2.Core.dll"));
                ExtractResource(asm, "swainOffice.WebView2.WinForms.dll", Path.Combine(baseDir, "Microsoft.Web.WebView2.WinForms.dll"));
                ExtractResource(asm, "swainOffice.WebView2Loader.dll", loaderPath);

                string zipTemp = Path.Combine(Path.GetTempPath(), "swainoffice-dist-" + Guid.NewGuid().ToString("N") + ".zip");
                try
                {
                    ExtractResource(asm, "swainOffice.dist.zip", zipTemp);
                    if (Directory.Exists(distDir))
                        Directory.Delete(distDir, true);
                    Directory.CreateDirectory(distDir);
                    ZipFile.ExtractToDirectory(zipTemp, distDir);
                }
                finally
                {
                    if (File.Exists(zipTemp)) File.Delete(zipTemp);
                }
            }

            return baseDir;
        }

        private static void ExtractResource(Assembly asm, string resourceName, string destPath)
        {
            using (Stream s = asm.GetManifestResourceStream(resourceName))
            {
                if (s == null) throw new InvalidOperationException("Missing embedded resource: " + resourceName);
                using (FileStream fs = File.Create(destPath))
                    s.CopyTo(fs);
            }
        }

        [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
        private static void RunHostWindow()
        {
            string distDir = Path.Combine(_runtimeDir, "dist");
            int port = GetFreePort();
            string prefix = "http://127.0.0.1:" + port + "/";

            var listener = new HttpListener();
            listener.Prefixes.Add(prefix);
            listener.Start();

            var stopEvent = new ManualResetEventSlim(false);
            var serverThread = new Thread(() => ServeLoop(listener, distDir, stopEvent))
            {
                IsBackground = true
            };
            serverThread.Start();

            string targetUrl = "http://127.0.0.1:" + port + AppRoute;
            string userDataDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "swainOffice",
                "webview2-data"
            );
            Directory.CreateDirectory(userDataDir);

            using (var form = new NativeAppForm(AppTitle, targetUrl, userDataDir))
            {
                Application.Run(form);
            }

            stopEvent.Set();
            try { listener.Stop(); } catch { }
            try { listener.Close(); } catch { }
        }

        private static int GetFreePort()
        {
            var tcp = new TcpListener(IPAddress.Loopback, 0);
            tcp.Start();
            int port = ((IPEndPoint)tcp.LocalEndpoint).Port;
            tcp.Stop();
            return port;
        }

        private static void ServeLoop(HttpListener listener, string rootDir, ManualResetEventSlim stopEvent)
        {
            while (!stopEvent.IsSet && listener.IsListening)
            {
                try
                {
                    HttpListenerContext ctx = listener.GetContext();
                    ThreadPool.QueueUserWorkItem(_ => HandleRequest(ctx, rootDir));
                }
                catch
                {
                    break;
                }
            }
        }

        private static void HandleRequest(HttpListenerContext ctx, string rootDir)
        {
            try
            {
                string rel = (ctx.Request.Url.AbsolutePath ?? "/").TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
                string filePath = string.IsNullOrEmpty(rel) ? Path.Combine(rootDir, "index.html") : Path.Combine(rootDir, rel);

                string fullRoot = Path.GetFullPath(rootDir);
                string fullFile = Path.GetFullPath(filePath);
                if (!fullFile.StartsWith(fullRoot, StringComparison.OrdinalIgnoreCase) || !File.Exists(fullFile))
                    fullFile = Path.Combine(rootDir, "index.html");

                byte[] bytes = File.ReadAllBytes(fullFile);
                ctx.Response.ContentType = GetContentType(fullFile);
                ctx.Response.ContentLength64 = bytes.Length;
                ctx.Response.StatusCode = 200;
                ctx.Response.OutputStream.Write(bytes, 0, bytes.Length);
                ctx.Response.OutputStream.Close();
            }
            catch
            {
                try { ctx.Response.Abort(); } catch { }
            }
        }

        private static string GetContentType(string path)
        {
            string ext = Path.GetExtension(path).ToLowerInvariant();
            switch (ext)
            {
                case ".html": return "text/html; charset=utf-8";
                case ".js":
                case ".mjs": return "application/javascript; charset=utf-8";
                case ".css": return "text/css; charset=utf-8";
                case ".json":
                case ".webmanifest": return "application/json; charset=utf-8";
                case ".svg": return "image/svg+xml";
                case ".png": return "image/png";
                case ".jpg":
                case ".jpeg": return "image/jpeg";
                case ".woff": return "font/woff";
                case ".woff2": return "font/woff2";
                case ".ico": return "image/x-icon";
                default: return "application/octet-stream";
            }
        }
    }

    internal sealed class NativeAppForm : Form
    {
        private readonly WebView2 _webView;
        private readonly string _targetUrl;
        private readonly string _userDataDir;

        public NativeAppForm(string title, string targetUrl, string userDataDir)
        {
            _targetUrl = targetUrl;
            _userDataDir = userDataDir;

            Text = title;
            Width = 1360;
            Height = 860;
            MinimumSize = new Size(920, 600);
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.White;

            _webView = new WebView2
            {
                Dock = DockStyle.Fill
            };
            Controls.Add(_webView);

            Load += OnFormLoad;
        }

        private async void OnFormLoad(object sender, EventArgs e)
        {
            try
            {
                var env = await CoreWebView2Environment.CreateAsync(null, _userDataDir);
                await _webView.EnsureCoreWebView2Async(env);
                _webView.CoreWebView2.Settings.AreDefaultContextMenusEnabled = true;
                _webView.CoreWebView2.Settings.IsStatusBarEnabled = false;
                _webView.CoreWebView2.Settings.AreDevToolsEnabled = false;
                _webView.Source = new Uri(_targetUrl);
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    this,
                    "Failed to initialize Microsoft Edge WebView2.\n\n" + ex.Message,
                    Text,
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
            }
        }
    }
}
