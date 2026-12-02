using System;
using System.Drawing;
using System.Drawing.Printing;
using System.IO;
using System.Text.RegularExpressions;
using System.Windows.Forms;

namespace SwainOffice.NativeWord
{
    internal static class Program
    {
        [STAThread]
        private static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new WordForm());
        }
    }

    public sealed class WordForm : Form
    {
        private static readonly Color WordBlue = Color.FromArgb(24, 90, 189);
        private static readonly Color RibbonBg = Color.FromArgb(243, 243, 243);
        private static readonly Color CanvasBg = Color.FromArgb(230, 232, 236);

        private readonly RichTextBox _editor;
        private readonly ComboBox _fontBox;
        private readonly ComboBox _sizeBox;
        private readonly Button _boldBtn;
        private readonly Button _italicBtn;
        private readonly Button _underlineBtn;
        private readonly Button _strikeBtn;
        private readonly Button _bulletBtn;
        private readonly Label _headerTitle;
        private readonly ToolStripStatusLabel _statusLabel;
        private readonly ToolStripStatusLabel _wordCountLabel;
        private readonly ToolStripStatusLabel _zoomLabel;
        private readonly PrintDocument _printDoc;

        private string _currentPath;
        private bool _dirty;
        private int _printCharIndex;

        public WordForm()
        {
            Text = "Document1 - swainOffice Word";
            Width = 1220;
            Height = 820;
            MinimumSize = new Size(860, 560);
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = CanvasBg;

            _printDoc = new PrintDocument();
            _printDoc.BeginPrint += (s, e) => { _printCharIndex = 0; };
            _printDoc.PrintPage += OnPrintPage;

            // MS Word-style Blue Top Bar with Quick Access
            var topBar = new Panel
            {
                Dock = DockStyle.Top,
                Height = 38,
                BackColor = WordBlue,
                Padding = new Padding(10, 4, 10, 4)
            };
            var brandBadge = new Label
            {
                Text = "W",
                Width = 26,
                Height = 26,
                Left = 10,
                Top = 6,
                TextAlign = ContentAlignment.MiddleCenter,
                BackColor = Color.White,
                ForeColor = WordBlue,
                Font = new Font("Segoe UI", 11f, FontStyle.Bold)
            };
            var qaSave = CreateTopButton("Save", 46, (s, e) => SaveDocument());
            var qaUndo = CreateTopButton("Undo", 100, (s, e) => _editor.Undo());
            var qaRedo = CreateTopButton("Redo", 154, (s, e) => _editor.Redo());

            _headerTitle = new Label
            {
                Text = "Document1 - swainOffice Word",
                ForeColor = Color.White,
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold),
                AutoSize = false,
                TextAlign = ContentAlignment.MiddleCenter,
                Dock = DockStyle.Fill
            };
            topBar.Controls.Add(_headerTitle);
            topBar.Controls.Add(brandBadge);
            topBar.Controls.Add(qaSave);
            topBar.Controls.Add(qaUndo);
            topBar.Controls.Add(qaRedo);
            brandBadge.BringToFront();
            qaSave.BringToFront();
            qaUndo.BringToFront();
            qaRedo.BringToFront();

            // MS Word-style Ribbon Tabs
            var ribbon = new TabControl
            {
                Dock = DockStyle.Top,
                Height = 106,
                Font = new Font("Segoe UI", 9f),
                Padding = new Point(14, 4)
            };

            // File Tab
            var fileTab = new TabPage("File") { BackColor = RibbonBg };
            var fileFlow = CreateRibbonFlow();
            fileFlow.Controls.Add(CreateRibbonGroup("Document",
                MakeRibbonBtn("New", (s, e) => NewDocument(), 54),
                MakeRibbonBtn("Open...", (s, e) => OpenDocument(), 62),
                MakeRibbonBtn("Save", (s, e) => SaveDocument(), 54),
                MakeRibbonBtn("Save As...", (s, e) => SaveDocumentAs(), 72)));
            fileFlow.Controls.Add(CreateRibbonGroup("Print",
                MakeRibbonBtn("Preview", (s, e) => PrintPreview(), 64),
                MakeRibbonBtn("Print...", (s, e) => PrintDocumentDialog(), 60)));
            fileTab.Controls.Add(fileFlow);

            // Home Tab
            var homeTab = new TabPage("Home") { BackColor = RibbonBg };
            var homeFlow = CreateRibbonFlow();

            homeFlow.Controls.Add(CreateRibbonGroup("Clipboard",
                MakeRibbonBtn("Cut", (s, e) => _editor.Cut(), 48),
                MakeRibbonBtn("Copy", (s, e) => _editor.Copy(), 52),
                MakeRibbonBtn("Paste", (s, e) => _editor.Paste(), 54)));

            _fontBox = new ComboBox { Width = 136, DropDownStyle = ComboBoxStyle.DropDownList, Font = new Font("Segoe UI", 9f) };
            foreach (var f in new[] { "Calibri", "Segoe UI", "Arial", "Times New Roman", "Georgia", "Consolas", "Verdana" })
                _fontBox.Items.Add(f);
            _fontBox.SelectedItem = "Calibri";
            _fontBox.SelectedIndexChanged += (s, e) => ApplyFontChange();

            _sizeBox = new ComboBox { Width = 54, DropDownStyle = ComboBoxStyle.DropDownList, Font = new Font("Segoe UI", 9f) };
            foreach (var sz in new[] { "8", "9", "10", "11", "12", "14", "16", "18", "20", "24", "28", "36", "48", "72" })
                _sizeBox.Items.Add(sz);
            _sizeBox.SelectedItem = "11";
            _sizeBox.SelectedIndexChanged += (s, e) => ApplyFontChange();

            _boldBtn = MakeRibbonBtn("B", (s, e) => ToggleStyle(FontStyle.Bold), 30, FontStyle.Bold);
            _italicBtn = MakeRibbonBtn("I", (s, e) => ToggleStyle(FontStyle.Italic), 30, FontStyle.Italic);
            _underlineBtn = MakeRibbonBtn("U", (s, e) => ToggleStyle(FontStyle.Underline), 30, FontStyle.Underline);
            _strikeBtn = MakeRibbonBtn("S", (s, e) => ToggleStyle(FontStyle.Strikeout), 30, FontStyle.Strikeout);
            var colorBtn = MakeRibbonBtn("A", (s, e) => PickTextColor(), 32, FontStyle.Bold);
            colorBtn.ForeColor = Color.Crimson;
            var hiBtn = MakeRibbonBtn("Highlight", (s, e) => PickHighlightColor(), 66);

            homeFlow.Controls.Add(CreateRibbonGroup("Font",
                _fontBox, _sizeBox, _boldBtn, _italicBtn, _underlineBtn, _strikeBtn, colorBtn, hiBtn));

            _bulletBtn = MakeRibbonBtn("Bullets", (s, e) =>
            {
                _editor.SelectionBullet = !_editor.SelectionBullet;
                SyncToolbarWithSelection();
            }, 58);

            homeFlow.Controls.Add(CreateRibbonGroup("Paragraph",
                MakeRibbonBtn("Left", (s, e) => { _editor.SelectionAlignment = HorizontalAlignment.Left; }, 48),
                MakeRibbonBtn("Center", (s, e) => { _editor.SelectionAlignment = HorizontalAlignment.Center; }, 56),
                MakeRibbonBtn("Right", (s, e) => { _editor.SelectionAlignment = HorizontalAlignment.Right; }, 52),
                _bulletBtn,
                MakeRibbonBtn("Indent +", (s, e) => { _editor.SelectionIndent += 24; }, 60),
                MakeRibbonBtn("Indent -", (s, e) => { _editor.SelectionIndent = Math.Max(0, _editor.SelectionIndent - 24); }, 60)));

            homeFlow.Controls.Add(CreateRibbonGroup("Editing",
                MakeRibbonBtn("Find & Replace", (s, e) => ShowFindReplaceDialog(), 98),
                MakeRibbonBtn("Select All", (s, e) => _editor.SelectAll(), 72)));

            homeTab.Controls.Add(homeFlow);

            // Insert Tab
            var insertTab = new TabPage("Insert") { BackColor = RibbonBg };
            var insertFlow = CreateRibbonFlow();
            insertFlow.Controls.Add(CreateRibbonGroup("Text & Elements",
                MakeRibbonBtn("Date & Time", (s, e) => InsertText(DateTime.Now.ToString("MMMM dd, yyyy h:mm tt")), 88),
                MakeRibbonBtn("Divider Line", (s, e) => InsertText("\n________________________________________\n"), 88),
                MakeRibbonBtn("Heading 1", (s, e) => ApplyHeading(20f, true), 78),
                MakeRibbonBtn("Heading 2", (s, e) => ApplyHeading(15f, true), 78),
                MakeRibbonBtn("Normal", (s, e) => ApplyHeading(11f, false), 66)));
            insertTab.Controls.Add(insertFlow);

            // View Tab
            var viewTab = new TabPage("View") { BackColor = RibbonBg };
            var viewFlow = CreateRibbonFlow();
            viewFlow.Controls.Add(CreateRibbonGroup("Zoom",
                MakeRibbonBtn("Zoom In +", (s, e) => AdjustZoom(0.1f), 76),
                MakeRibbonBtn("Zoom Out -", (s, e) => AdjustZoom(-0.1f), 82),
                MakeRibbonBtn("100%", (s, e) => SetZoom(1.0f), 54)));
            viewFlow.Controls.Add(CreateRibbonGroup("Page",
                MakeRibbonBtn("Light Paper", (s, e) => { _editor.BackColor = Color.White; _editor.ForeColor = Color.FromArgb(24, 24, 27); }, 82),
                MakeRibbonBtn("Warm Cream", (s, e) => { _editor.BackColor = Color.FromArgb(253, 248, 236); _editor.ForeColor = Color.FromArgb(30, 30, 30); }, 88)));
            viewTab.Controls.Add(viewFlow);

            ribbon.TabPages.AddRange(new[] { fileTab, homeTab, insertTab, viewTab });
            ribbon.SelectedTab = homeTab;

            // Centered Paper Workspace
            var workspace = new Panel
            {
                Dock = DockStyle.Fill,
                AutoScroll = true,
                BackColor = CanvasBg,
                Padding = new Padding(0, 24, 0, 24)
            };

            var paperContainer = new Panel
            {
                Width = 816,
                Height = 1056,
                BackColor = Color.White,
                Padding = new Padding(64, 56, 64, 56)
            };
            paperContainer.Paint += (s, e) =>
            {
                ControlPaint.DrawBorder(e.Graphics, paperContainer.ClientRectangle,
                    Color.FromArgb(203, 213, 225), ButtonBorderStyle.Solid);
            };

            _editor = new RichTextBox
            {
                Dock = DockStyle.Fill,
                BorderStyle = BorderStyle.None,
                Font = new Font("Calibri", 11f),
                BackColor = Color.White,
                ForeColor = Color.FromArgb(24, 24, 27),
                AcceptsTab = true,
                EnableAutoDragDrop = true
            };
            _editor.TextChanged += (s, e) =>
            {
                _dirty = true;
                UpdateWordCount();
                UpdateTitle();
            };
            _editor.SelectionChanged += (s, e) => SyncToolbarWithSelection();

            paperContainer.Controls.Add(_editor);
            workspace.Controls.Add(paperContainer);
            workspace.Resize += (s, e) =>
            {
                int x = Math.Max(20, (workspace.ClientSize.Width - paperContainer.Width) / 2);
                paperContainer.Location = new Point(x, 24);
            };

            // MS Word-style Blue Status Bar
            var status = new StatusStrip { BackColor = WordBlue, ForeColor = Color.White };
            _statusLabel = new ToolStripStatusLabel("Page 1 of 1 · Pure Native MS Word Experience") { ForeColor = Color.White };
            _wordCountLabel = new ToolStripStatusLabel("0 words | 0 chars") { Spring = true, TextAlign = ContentAlignment.MiddleRight, ForeColor = Color.White };
            _zoomLabel = new ToolStripStatusLabel("100%") { ForeColor = Color.White };
            status.Items.AddRange(new ToolStripItem[] { _statusLabel, _wordCountLabel, _zoomLabel });

            Controls.Add(workspace);
            Controls.Add(ribbon);
            Controls.Add(topBar);
            Controls.Add(status);

            FormClosing += (s, e) =>
            {
                if (!ConfirmDiscardChanges()) e.Cancel = true;
            };
        }

        private static Button CreateTopButton(string text, int left, EventHandler onClick)
        {
            var btn = new Button
            {
                Text = text,
                Left = left,
                Top = 7,
                Width = 50,
                Height = 24,
                FlatStyle = FlatStyle.Flat,
                ForeColor = Color.White,
                BackColor = Color.FromArgb(35, 108, 210),
                Font = new Font("Segoe UI", 8f, FontStyle.Bold),
                Cursor = Cursors.Hand
            };
            btn.FlatAppearance.BorderSize = 0;
            btn.Click += onClick;
            return btn;
        }

        private static FlowLayoutPanel CreateRibbonFlow()
        {
            return new FlowLayoutPanel
            {
                Dock = DockStyle.Fill,
                FlowDirection = FlowDirection.LeftToRight,
                WrapContents = false,
                Padding = new Padding(6, 4, 6, 4),
                BackColor = RibbonBg
            };
        }

        private static Panel CreateRibbonGroup(string title, params Control[] controls)
        {
            var group = new Panel
            {
                Height = 68,
                AutoSize = true,
                Margin = new Padding(0, 0, 8, 0),
                Padding = new Padding(6, 4, 8, 2),
                BackColor = Color.White
            };
            group.Paint += (s, e) =>
            {
                e.Graphics.DrawLine(Pens.LightGray, group.Width - 1, 4, group.Width - 1, group.Height - 4);
            };
            var row = new FlowLayoutPanel
            {
                Dock = DockStyle.Top,
                Height = 42,
                AutoSize = true,
                FlowDirection = FlowDirection.LeftToRight,
                WrapContents = false
            };
            row.Controls.AddRange(controls);
            var lbl = new Label
            {
                Text = title,
                Dock = DockStyle.Bottom,
                Height = 16,
                TextAlign = ContentAlignment.MiddleCenter,
                ForeColor = Color.DimGray,
                Font = new Font("Segoe UI", 7.5f)
            };
            group.Controls.Add(row);
            group.Controls.Add(lbl);
            return group;
        }

        private static Button MakeRibbonBtn(string text, EventHandler onClick, int width, FontStyle style = FontStyle.Regular)
        {
            var btn = new Button
            {
                Text = text,
                Width = width,
                Height = 32,
                FlatStyle = FlatStyle.Flat,
                BackColor = Color.White,
                ForeColor = Color.FromArgb(30, 41, 59),
                Font = new Font("Segoe UI", 8.5f, style),
                Margin = new Padding(2),
                Cursor = Cursors.Hand
            };
            btn.FlatAppearance.BorderColor = Color.FromArgb(226, 232, 240);
            btn.FlatAppearance.MouseOverBackColor = Color.FromArgb(219, 234, 254);
            btn.Click += onClick;
            return btn;
        }

        private void InsertText(string txt)
        {
            _editor.SelectedText = txt;
            _editor.Focus();
        }

        private void ApplyHeading(float size, bool bold)
        {
            _editor.SelectionFont = new Font("Calibri", size, bold ? FontStyle.Bold : FontStyle.Regular);
            _editor.Focus();
        }

        private void UpdateTitle()
        {
            var name = string.IsNullOrEmpty(_currentPath) ? "Document1" : Path.GetFileName(_currentPath);
            var title = string.Format("{0}{1} - swainOffice Word", name, _dirty ? "*" : "");
            Text = title;
            _headerTitle.Text = title;
        }

        private void UpdateWordCount()
        {
            var text = _editor.Text ?? string.Empty;
            var words = string.IsNullOrWhiteSpace(text) ? 0 : Regex.Matches(text, @"\b\S+\b").Count;
            _wordCountLabel.Text = string.Format("{0} words | {1} chars", words, text.Length);
        }

        private void SyncToolbarWithSelection()
        {
            var f = _editor.SelectionFont;
            if (f != null)
            {
                _boldBtn.BackColor = f.Bold ? Color.FromArgb(191, 219, 254) : Color.White;
                _italicBtn.BackColor = f.Italic ? Color.FromArgb(191, 219, 254) : Color.White;
                _underlineBtn.BackColor = f.Underline ? Color.FromArgb(191, 219, 254) : Color.White;
                _strikeBtn.BackColor = f.Strikeout ? Color.FromArgb(191, 219, 254) : Color.White;
                if (_fontBox.Items.Contains(f.FontFamily.Name))
                    _fontBox.SelectedItem = f.FontFamily.Name;
                var sz = ((int)Math.Round(f.Size)).ToString();
                if (_sizeBox.Items.Contains(sz))
                    _sizeBox.SelectedItem = sz;
            }
            _bulletBtn.BackColor = _editor.SelectionBullet ? Color.FromArgb(191, 219, 254) : Color.White;
        }

        private void ToggleStyle(FontStyle style)
        {
            var current = _editor.SelectionFont ?? _editor.Font;
            _editor.SelectionFont = new Font(current.FontFamily, current.Size, current.Style ^ style);
            SyncToolbarWithSelection();
            _editor.Focus();
        }

        private void ApplyFontChange()
        {
            var family = _fontBox.SelectedItem != null ? _fontBox.SelectedItem.ToString() : "Calibri";
            float size;
            if (_sizeBox.SelectedItem == null || !float.TryParse(_sizeBox.SelectedItem.ToString(), out size))
                size = 11f;
            var current = _editor.SelectionFont ?? _editor.Font;
            _editor.SelectionFont = new Font(family, size, current.Style);
            _editor.Focus();
        }

        private void PickTextColor()
        {
            using (var dlg = new ColorDialog { Color = _editor.SelectionColor })
            {
                if (dlg.ShowDialog(this) == DialogResult.OK)
                    _editor.SelectionColor = dlg.Color;
            }
        }

        private void PickHighlightColor()
        {
            using (var dlg = new ColorDialog { Color = _editor.SelectionBackColor })
            {
                if (dlg.ShowDialog(this) == DialogResult.OK)
                    _editor.SelectionBackColor = dlg.Color;
            }
        }

        private void AdjustZoom(float delta)
        {
            SetZoom(Math.Max(0.5f, Math.Min(3.0f, _editor.ZoomFactor + delta)));
        }

        private void SetZoom(float factor)
        {
            _editor.ZoomFactor = factor;
            _zoomLabel.Text = string.Format("{0}%", (int)Math.Round(factor * 100));
        }

        private bool ConfirmDiscardChanges()
        {
            if (!_dirty) return true;
            var res = MessageBox.Show(this, "Save changes to the current document before continuing?",
                "swainOffice Word", MessageBoxButtons.YesNoCancel, MessageBoxIcon.Question);
            if (res == DialogResult.Cancel) return false;
            if (res == DialogResult.Yes) return SaveDocument();
            return true;
        }

        private void NewDocument()
        {
            if (!ConfirmDiscardChanges()) return;
            _editor.Clear();
            _currentPath = null;
            _dirty = false;
            UpdateWordCount();
            UpdateTitle();
            _statusLabel.Text = "New document created";
        }

        private void OpenDocument()
        {
            if (!ConfirmDiscardChanges()) return;
            using (var dlg = new OpenFileDialog
            {
                Filter = "Rich Text Format (*.rtf)|*.rtf|Plain Text (*.txt)|*.txt|All Files (*.*)|*.*"
            })
            {
                if (dlg.ShowDialog(this) != DialogResult.OK) return;
                if (dlg.FileName.EndsWith(".rtf", StringComparison.OrdinalIgnoreCase))
                    _editor.LoadFile(dlg.FileName, RichTextBoxStreamType.RichText);
                else
                    _editor.Text = File.ReadAllText(dlg.FileName);
                _currentPath = dlg.FileName;
                _dirty = false;
                UpdateWordCount();
                UpdateTitle();
                _statusLabel.Text = "Opened " + Path.GetFileName(_currentPath);
            }
        }

        private bool SaveDocument()
        {
            if (string.IsNullOrEmpty(_currentPath)) return SaveDocumentAs();
            WriteToPath(_currentPath);
            return true;
        }

        private bool SaveDocumentAs()
        {
            using (var dlg = new SaveFileDialog
            {
                Filter = "Rich Text Format (*.rtf)|*.rtf|Plain Text (*.txt)|*.txt",
                FileName = string.IsNullOrEmpty(_currentPath) ? "Document1.rtf" : Path.GetFileName(_currentPath)
            })
            {
                if (dlg.ShowDialog(this) != DialogResult.OK) return false;
                _currentPath = dlg.FileName;
                WriteToPath(_currentPath);
                return true;
            }
        }

        private void WriteToPath(string path)
        {
            if (path.EndsWith(".rtf", StringComparison.OrdinalIgnoreCase))
                _editor.SaveFile(path, RichTextBoxStreamType.RichText);
            else
                File.WriteAllText(path, _editor.Text);
            _dirty = false;
            UpdateTitle();
            _statusLabel.Text = "Saved " + Path.GetFileName(path);
        }

        private void PrintPreview()
        {
            using (var dlg = new PrintPreviewDialog { Document = _printDoc, Width = 900, Height = 680 })
                dlg.ShowDialog(this);
        }

        private void PrintDocumentDialog()
        {
            using (var dlg = new PrintDialog { Document = _printDoc })
            {
                if (dlg.ShowDialog(this) == DialogResult.OK)
                    _printDoc.Print();
            }
        }

        private void OnPrintPage(object sender, PrintPageEventArgs e)
        {
            var text = _editor.Text ?? string.Empty;
            var font = _editor.Font;
            var area = e.MarginBounds;
            int charsFitted;
            int linesFilled;
            e.Graphics.MeasureString(text.Substring(_printCharIndex), font, area.Size, StringFormat.GenericTypographic, out charsFitted, out linesFilled);
            e.Graphics.DrawString(text.Substring(_printCharIndex, charsFitted), font, Brushes.Black, area, StringFormat.GenericTypographic);
            _printCharIndex += charsFitted;
            e.HasMorePages = _printCharIndex < text.Length;
        }

        private void ShowFindReplaceDialog()
        {
            using (var dlg = new Form
            {
                Text = "Find & Replace",
                Width = 380,
                Height = 190,
                FormBorderStyle = FormBorderStyle.FixedDialog,
                StartPosition = FormStartPosition.CenterParent,
                MaximizeBox = false,
                MinimizeBox = false
            })
            {
                var lblFind = new Label { Text = "Find:", Left = 16, Top = 20, Width = 70 };
                var txtFind = new TextBox { Left = 92, Top = 17, Width = 256 };
                var lblRep = new Label { Text = "Replace:", Left = 16, Top = 55, Width = 70 };
                var txtRep = new TextBox { Left = 92, Top = 52, Width = 256 };

                var btnFind = new Button { Text = "Find Next", Left = 92, Top = 98, Width = 84 };
                var btnRep = new Button { Text = "Replace", Left = 182, Top = 98, Width = 80 };
                var btnAll = new Button { Text = "Replace All", Left = 268, Top = 98, Width = 80 };

                btnFind.Click += (s, e) =>
                {
                    if (string.IsNullOrEmpty(txtFind.Text)) return;
                    int idx = _editor.Find(txtFind.Text, _editor.SelectionStart + _editor.SelectionLength, RichTextBoxFinds.None);
                    if (idx < 0) idx = _editor.Find(txtFind.Text, 0, RichTextBoxFinds.None);
                    if (idx < 0) MessageBox.Show(dlg, "Text not found.", "Find");
                };
                btnRep.Click += (s, e) =>
                {
                    if (string.Equals(_editor.SelectedText, txtFind.Text, StringComparison.OrdinalIgnoreCase))
                        _editor.SelectedText = txtRep.Text;
                    btnFind.PerformClick();
                };
                btnAll.Click += (s, e) =>
                {
                    if (string.IsNullOrEmpty(txtFind.Text)) return;
                    _editor.Text = _editor.Text.Replace(txtFind.Text, txtRep.Text);
                };

                dlg.Controls.AddRange(new Control[] { lblFind, txtFind, lblRep, txtRep, btnFind, btnRep, btnAll });
                dlg.ShowDialog(this);
            }
        }
    }
}
