using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;

namespace SwainOfficeLauncher
{
    internal static class Program
    {
#if APP_WORD
        private const string AppRoute = "/standalone/word";
        private const string AppName = "swainOffice Word";
#elif APP_EXCEL
        private const string AppRoute = "/standalone/excel";
        private const string AppName = "swainOffice Excel";
#elif APP_PPT
        private const string AppRoute = "/standalone/ppt";
        private const string AppName = "swainOffice PowerPoint";
#else
        private const string AppRoute = "/standalone/word";
        private const string AppName = "swainOffice";
#endif

        private static readonly Dictionary<string, string> MimeTypes = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            { ".html", "text/html; charset=utf-8" },
            { ".js", "application/javascript; charset=utf-8" },
            { ".mjs", "application/javascript; charset=utf-8" },
            { ".css", "text/css; charset=utf-8" },
            { ".svg", "image/svg+xml" },
            { ".png", "image/png" },
            { ".jpg", "image/jpeg" },
            { ".jpeg", "image/jpeg" },
            { ".woff2", "font/woff2" },
            { ".woff", "font/woff" },
            { ".json", "application/json; charset=utf-8" },
            { ".webmanifest", "application/manifest+json; charset=utf-8" },
            { ".ico", "image/x-icon" }
        };

        [STAThread]
        private static void Main()
        {
            try
            {
                string webRoot = ExtractEmbeddedApp();
                int port = GetFreePort();
                string prefix = string.Format("http://127.0.0.1:{0}/", port);

                using (var listener = new HttpListener())
                {
                    listener.Prefixes.Add(prefix);
                    listener.Start();

                    var running = true;
                    var serverThread = new Thread(() => ServeLoop(listener, webRoot, () => running))
                    {
                        IsBackground = true
                    };
                    serverThread.Start();

                    string targetUrl = string.Format("http://127.0.0.1:{0}{1}", port, AppRoute);
                    LaunchDesktopWindow(targetUrl);

                    running = false;
                    listener.Stop();
                }
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Could not start " + AppName + ":\n" + ex.Message,
                    AppName,
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
            }
        }

        private static string ExtractEmbeddedApp()
        {
            var asm = Assembly.GetExecutingAssembly();
            string resourceName = "swainOffice.dist.zip";
            using (Stream resStream = asm.GetManifestResourceStream(resourceName))
            {
                if (resStream == null)
                {
                    throw new InvalidOperationException("Embedded app bundle not found.");
                }

                string baseDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "swainOffice",
                    "bundle-" + resStream.Length.ToString()
                );
                string marker = Path.Combine(baseDir, "index.html");

                if (!File.Exists(marker))
                {
                    Directory.CreateDirectory(baseDir);
                    string tempZip = Path.Combine(Path.GetTempPath(), "swainoffice_" + Guid.NewGuid().ToString("N") + ".zip");
                    try
                    {
                        using (var fs = File.Create(tempZip))
                        {
                            resStream.CopyTo(fs);
                        }
                        ZipFile.ExtractToDirectory(tempZip, baseDir);
                    }
                    finally
                    {
                        if (File.Exists(tempZip)) File.Delete(tempZip);
                    }
                }

                return baseDir;
            }
        }

        private static int GetFreePort()
        {
            var listener = new TcpListener(IPAddress.Loopback, 0);
            listener.Start();
            int port = ((IPEndPoint)listener.LocalEndpoint).Port;
            listener.Stop();
            return port;
        }

        private static void ServeLoop(HttpListener listener, string webRoot, Func<bool> isRunning)
        {
            while (isRunning())
            {
                try
                {
                    var ctx = listener.GetContext();
                    ThreadPool.QueueUserWorkItem(_ => HandleRequest(ctx, webRoot));
                }
                catch
                {
                    if (!isRunning()) break;
                }
            }
        }

        private static void HandleRequest(HttpListenerContext ctx, string webRoot)
        {
            try
            {
                string rawPath = ctx.Request.Url != null ? ctx.Request.Url.AbsolutePath : "/";
                string relPath = rawPath.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
                string fullPath = Path.GetFullPath(Path.Combine(webRoot, relPath));

                if (!fullPath.StartsWith(webRoot, StringComparison.OrdinalIgnoreCase) || !File.Exists(fullPath))
                {
                    fullPath = Path.Combine(webRoot, "index.html");
                }

                string ext = Path.GetExtension(fullPath);
                string mime;
                if (!MimeTypes.TryGetValue(ext, out mime))
                {
                    mime = "application/octet-stream";
                }

                byte[] data = File.ReadAllBytes(fullPath);
                ctx.Response.ContentType = mime;
                ctx.Response.ContentLength64 = data.Length;
                ctx.Response.OutputStream.Write(data, 0, data.Length);
                ctx.Response.OutputStream.Close();
            }
            catch
            {
                try { ctx.Response.Abort(); } catch { }
            }
        }

        private static void LaunchDesktopWindow(string url)
        {
            string browserPath = FindChromiumBrowser();
            if (!string.IsNullOrEmpty(browserPath))
            {
                string profileDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "swainOffice",
                    "desktop-profile"
                );
                Directory.CreateDirectory(profileDir);

                var psi = new ProcessStartInfo
                {
                    FileName = browserPath,
                    Arguments = string.Format("--app=\"{0}\" --user-data-dir=\"{1}\" --no-first-run --disable-extensions", url, profileDir),
                    UseShellExecute = false
                };

                using (var proc = Process.Start(psi))
                {
                    if (proc != null)
                    {
                        proc.WaitForExit();
                        return;
                    }
                }
            }

            Process.Start(new ProcessStartInfo { FileName = url, UseShellExecute = true });
            MessageBox.Show(
                AppName + " opened in your default browser.\nClick OK after you finish using it to stop the local app server.",
                AppName,
                MessageBoxButtons.OK,
                MessageBoxIcon.Information
            );
        }

        private static string FindChromiumBrowser()
        {
            string localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string pf = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
            string pf86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);

            string[] candidates = new[]
            {
                Path.Combine(pf86, @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(pf, @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(pf, @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(pf86, @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(localAppData, @"Google\Chrome\Application\chrome.exe")
            };

            foreach (string path in candidates)
            {
                if (!string.IsNullOrEmpty(path) && File.Exists(path))
                {
                    return path;
                }
            }
            return null;
        }
    }
}
