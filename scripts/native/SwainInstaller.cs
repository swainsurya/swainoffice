using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Win32;

namespace SwainOffice.Installer
{
    internal static class Program
    {
        [STAThread]
        private static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new SetupForm());
        }
    }

    public sealed class SetupForm : Form
    {
        private readonly CheckBox _chkWord;
        private readonly CheckBox _chkExcel;
        private readonly CheckBox _chkPpt;
        private readonly CheckBox _chkDesktop;
        private readonly CheckBox _chkStartMenu;
        private readonly TextBox _pathBox;
        private readonly ProgressBar _progress;
        private readonly Label _statusLabel;
        private readonly Button _installBtn;
        private readonly Button _browseBtn;
        private readonly Button _closeBtn;

        public SetupForm()
        {
            Text = "swainOffice Setup";
            Width = 560;
            Height = 470;
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.White;
            Font = new Font("Segoe UI", 9.5f);

            var banner = new Panel
            {
                Dock = DockStyle.Top,
                Height = 82,
                BackColor = Color.FromArgb(24, 90, 189),
                Padding = new Padding(20, 14, 20, 14)
            };
            var title = new Label
            {
                Text = "Install swainOffice for Windows",
                ForeColor = Color.White,
                Font = new Font("Segoe UI", 14f, FontStyle.Bold),
                AutoSize = true,
                Left = 20,
                Top = 14
            };
            var subtitle = new Label
            {
                Text = "100% Pure Native Word, Excel & PowerPoint · Free · No Sign-In Required",
                ForeColor = Color.FromArgb(219, 234, 254),
                Font = new Font("Segoe UI", 9f),
                AutoSize = true,
                Left = 20,
                Top = 46
            };
            banner.Controls.Add(title);
            banner.Controls.Add(subtitle);

            var appsLbl = new Label
            {
                Text = "Choose apps to install:",
                Left = 24,
                Top = 98,
                AutoSize = true,
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold)
            };

            _chkWord = new CheckBox
            {
                Text = "swainOffice Word  (Rich documents, formatting & print)",
                Left = 28,
                Top = 126,
                Width = 480,
                Checked = true
            };
            _chkExcel = new CheckBox
            {
                Text = "swainOffice Excel  (Spreadsheets, formulas & CSV)",
                Left = 28,
                Top = 154,
                Width = 480,
                Checked = true
            };
            _chkPpt = new CheckBox
            {
                Text = "swainOffice PowerPoint  (Slides, shapes & F5 presenter)",
                Left = 28,
                Top = 182,
                Width = 480,
                Checked = true
            };

            var dirLbl = new Label
            {
                Text = "Install location:",
                Left = 24,
                Top = 222,
                AutoSize = true,
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold)
            };
            var defaultDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "swainOffice");
            _pathBox = new TextBox
            {
                Text = defaultDir,
                Left = 24,
                Top = 248,
                Width = 410
            };
            _browseBtn = new Button
            {
                Text = "Browse...",
                Left = 442,
                Top = 247,
                Width = 86,
                Height = 26
            };
            _browseBtn.Click += (s, e) =>
            {
                using (var dlg = new FolderBrowserDialog { SelectedPath = _pathBox.Text })
                {
                    if (dlg.ShowDialog(this) == DialogResult.OK)
                        _pathBox.Text = Path.Combine(dlg.SelectedPath, "swainOffice");
                }
            };

            _chkDesktop = new CheckBox
            {
                Text = "Create Desktop shortcuts",
                Left = 28,
                Top = 288,
                Width = 220,
                Checked = true
            };
            _chkStartMenu = new CheckBox
            {
                Text = "Create Start Menu shortcuts",
                Left = 260,
                Top = 288,
                Width = 240,
                Checked = true
            };

            _progress = new ProgressBar
            {
                Left = 24,
                Top = 330,
                Width = 504,
                Height = 18,
                Minimum = 0,
                Maximum = 100
            };
            _statusLabel = new Label
            {
                Text = "Ready to install.",
                Left = 24,
                Top = 354,
                Width = 504,
                ForeColor = Color.DimGray,
                Font = new Font("Segoe UI", 8.5f)
            };

            _installBtn = new Button
            {
                Text = "Install Now",
                Left = 316,
                Top = 386,
                Width = 112,
                Height = 32,
                BackColor = Color.FromArgb(24, 90, 189),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold)
            };
            _installBtn.FlatAppearance.BorderSize = 0;
            _installBtn.Click += OnInstallClick;

            _closeBtn = new Button
            {
                Text = "Cancel",
                Left = 436,
                Top = 386,
                Width = 92,
                Height = 32
            };
            _closeBtn.Click += (s, e) => Close();

            Controls.AddRange(new Control[]
            {
                banner, appsLbl, _chkWord, _chkExcel, _chkPpt,
                dirLbl, _pathBox, _browseBtn, _chkDesktop, _chkStartMenu,
                _progress, _statusLabel, _installBtn, _closeBtn
            });
        }

        private void OnInstallClick(object sender, EventArgs e)
        {
            if (!_chkWord.Checked && !_chkExcel.Checked && !_chkPpt.Checked)
            {
                MessageBox.Show(this, "Please select at least one app to install.", "swainOffice Setup",
                    MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }

            _installBtn.Enabled = false;
            _browseBtn.Enabled = false;

            try
            {
                string installDir = _pathBox.Text.Trim();
                Directory.CreateDirectory(installDir);
                string desktopDir = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
                string startMenuDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.StartMenu),
                    "Programs", "swainOffice");

                if (_chkStartMenu.Checked) Directory.CreateDirectory(startMenuDir);

                _progress.Value = 15;
                if (_chkWord.Checked)
                {
                    _statusLabel.Text = "Installing swainOffice Word...";
                    Application.DoEvents();
                    var exePath = ExtractResource("swainOffice.Word.exe", Path.Combine(installDir, "swainOffice-Word.exe"));
                    CreateShortcuts(exePath, "swainOffice Word", desktopDir, startMenuDir);
                }

                _progress.Value = 45;
                if (_chkExcel.Checked)
                {
                    _statusLabel.Text = "Installing swainOffice Excel...";
                    Application.DoEvents();
                    var exePath = ExtractResource("swainOffice.Excel.exe", Path.Combine(installDir, "swainOffice-Excel.exe"));
                    CreateShortcuts(exePath, "swainOffice Excel", desktopDir, startMenuDir);
                }

                _progress.Value = 75;
                if (_chkPpt.Checked)
                {
                    _statusLabel.Text = "Installing swainOffice PowerPoint...";
                    Application.DoEvents();
                    var exePath = ExtractResource("swainOffice.PowerPoint.exe", Path.Combine(installDir, "swainOffice-PowerPoint.exe"));
                    CreateShortcuts(exePath, "swainOffice PowerPoint", desktopDir, startMenuDir);
                }

                _progress.Value = 90;
                WriteUninstallerAndRegistry(installDir, desktopDir, startMenuDir);

                _progress.Value = 100;
                _statusLabel.Text = "Installation complete! Apps installed to " + installDir;
                _closeBtn.Text = "Finish";

                var openFolder = MessageBox.Show(this,
                    "swainOffice has been installed successfully!\n\nWould you like to open the install folder?",
                    "swainOffice Setup Complete",
                    MessageBoxButtons.YesNo,
                    MessageBoxIcon.Information);
                if (openFolder == DialogResult.Yes)
                    Process.Start("explorer.exe", installDir);
            }
            catch (Exception ex)
            {
                MessageBox.Show(this, "Installation failed:\n" + ex.Message, "swainOffice Setup",
                    MessageBoxButtons.OK, MessageBoxIcon.Error);
                _installBtn.Enabled = true;
                _browseBtn.Enabled = true;
            }
        }

        private static string ExtractResource(string resourceName, string targetPath)
        {
            using (var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(resourceName))
            {
                if (stream == null) throw new InvalidOperationException("Missing embedded resource: " + resourceName);
                using (var fs = File.Create(targetPath))
                    stream.CopyTo(fs);
            }
            return targetPath;
        }

        private void CreateShortcuts(string targetExe, string shortcutName, string desktopDir, string startMenuDir)
        {
            if (_chkDesktop.Checked)
                CreateShortcut(Path.Combine(desktopDir, shortcutName + ".lnk"), targetExe);
            if (_chkStartMenu.Checked)
                CreateShortcut(Path.Combine(startMenuDir, shortcutName + ".lnk"), targetExe);
        }

        private static void CreateShortcut(string shortcutPath, string targetPath)
        {
            var shellType = Type.GetTypeFromProgID("WScript.Shell");
            if (shellType == null) return;
            object shell = Activator.CreateInstance(shellType);
            object shortcut = shellType.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { shortcutPath });
            Type scType = shortcut.GetType();
            scType.InvokeMember("TargetPath", BindingFlags.SetProperty, null, shortcut, new object[] { targetPath });
            scType.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, shortcut, new object[] { Path.GetDirectoryName(targetPath) });
            scType.InvokeMember("Save", BindingFlags.InvokeMethod, null, shortcut, null);
        }

        private static void WriteUninstallerAndRegistry(string installDir, string desktopDir, string startMenuDir)
        {
            string uninstallBat = Path.Combine(installDir, "Uninstall.bat");
            File.WriteAllText(uninstallBat,
                "@echo off\r\n" +
                "del /f /q \"" + Path.Combine(desktopDir, "swainOffice Word.lnk") + "\" 2>nul\r\n" +
                "del /f /q \"" + Path.Combine(desktopDir, "swainOffice Excel.lnk") + "\" 2>nul\r\n" +
                "del /f /q \"" + Path.Combine(desktopDir, "swainOffice PowerPoint.lnk") + "\" 2>nul\r\n" +
                "rmdir /s /q \"" + startMenuDir + "\" 2>nul\r\n" +
                "reg delete \"HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\swainOffice\" /f 2>nul\r\n" +
                "cd /d \"%TEMP%\"\r\n" +
                "rmdir /s /q \"" + installDir + "\"\r\n");

            using (var key = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\swainOffice"))
            {
                if (key == null) return;
                key.SetValue("DisplayName", "swainOffice (Native Word, Excel & PowerPoint)");
                key.SetValue("Publisher", "swainOffice");
                key.SetValue("DisplayVersion", "1.0.0");
                key.SetValue("InstallLocation", installDir);
                key.SetValue("UninstallString", "cmd.exe /c \"" + uninstallBat + "\"");
                key.SetValue("NoModify", 1, RegistryValueKind.DWord);
                key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
            }
        }
    }
}
