using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Windows.Forms;
using System.Xml.Serialization;

namespace SwainOffice.NativePowerPoint
{
    internal static class Program
    {
        [STAThread]
        private static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new PowerPointForm());
        }
    }

    public enum ElementKind
    {
        TextBox,
        Rectangle,
        Ellipse
    }

    public class SlideElement
    {
        public ElementKind Kind { get; set; }
        public float X { get; set; }
        public float Y { get; set; }
        public float Width { get; set; }
        public float Height { get; set; }
        public string Text { get; set; }
        public float FontSize { get; set; }
        public bool Bold { get; set; }
        public int TextColorArgb { get; set; }
        public int FillColorArgb { get; set; }
    }

    public class SlideData
    {
        public string Title { get; set; }
        public string Notes { get; set; }
        public int BackgroundArgb { get; set; }
        public List<SlideElement> Elements { get; set; }

        public SlideData()
        {
            Elements = new List<SlideElement>();
            BackgroundArgb = Color.White.ToArgb();
        }
    }

    public class DeckData
    {
        public List<SlideData> Slides { get; set; }

        public DeckData()
        {
            Slides = new List<SlideData>();
        }
    }

    public sealed class PowerPointForm : Form
    {
        private const float SlideW = 960f;
        private const float SlideH = 540f;
        private static readonly Color PptOrange = Color.FromArgb(183, 71, 42);
        private static readonly Color RibbonBg = Color.FromArgb(243, 243, 243);

        private readonly ListBox _slideList;
        private readonly Panel _canvas;
        private readonly TextBox _notesBox;
        private readonly TextBox _elemTextBox;
        private readonly NumericUpDown _fontSizeBox;
        private readonly CheckBox _boldBox;
        private readonly Label _headerTitle;
        private readonly ToolStripStatusLabel _statusLabel;
        private readonly ToolStripStatusLabel _slideCountLabel;

        private DeckData _deck;
        private int _slideIndex;
        private int _selectedElemIndex = -1;
        private string _currentPath;
        private bool _dirty;
        private bool _syncing;

        private bool _dragging;
        private bool _resizing;
        private PointF _dragOffset;

        public PowerPointForm()
        {
            Text = "Presentation1 - swainOffice PowerPoint";
            Width = 1260;
            Height = 820;
            MinimumSize = new Size(900, 580);
            StartPosition = FormStartPosition.CenterScreen;
            KeyPreview = true;

            // MS PowerPoint Orange-Red Top Bar
            var topBar = new Panel
            {
                Dock = DockStyle.Top,
                Height = 38,
                BackColor = PptOrange,
                Padding = new Padding(10, 4, 10, 4)
            };
            var brandBadge = new Label
            {
                Text = "P",
                Width = 26,
                Height = 26,
                Left = 10,
                Top = 6,
                TextAlign = ContentAlignment.MiddleCenter,
                BackColor = Color.White,
                ForeColor = PptOrange,
                Font = new Font("Segoe UI", 11f, FontStyle.Bold)
            };
            var qaSave = CreateTopButton("Save", 46, (s, e) => SaveDeck());
            var qaPresent = CreateTopButton("Present", 100, (s, e) => StartPresenter(0), 62);

            _headerTitle = new Label
            {
                Text = "Presentation1 - swainOffice PowerPoint",
                ForeColor = Color.White,
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold),
                AutoSize = false,
                TextAlign = ContentAlignment.MiddleCenter,
                Dock = DockStyle.Fill
            };
            topBar.Controls.Add(_headerTitle);
            topBar.Controls.Add(brandBadge);
            topBar.Controls.Add(qaSave);
            topBar.Controls.Add(qaPresent);
            brandBadge.BringToFront();
            qaSave.BringToFront();
            qaPresent.BringToFront();

            // MS PowerPoint Ribbon
            var ribbon = new TabControl
            {
                Dock = DockStyle.Top,
                Height = 106,
                Font = new Font("Segoe UI", 9f),
                Padding = new Point(14, 4)
            };

            var fileTab = new TabPage("File") { BackColor = RibbonBg };
            var fileFlow = CreateRibbonFlow();
            fileFlow.Controls.Add(CreateRibbonGroup("Presentation",
                MakeRibbonBtn("New", (s, e) => NewDeck(), 54),
                MakeRibbonBtn("Open...", (s, e) => OpenDeck(), 62),
                MakeRibbonBtn("Save", (s, e) => SaveDeck(), 54),
                MakeRibbonBtn("Save As...", (s, e) => SaveDeckAs(), 72)));
            fileTab.Controls.Add(fileFlow);

            var homeTab = new TabPage("Home") { BackColor = RibbonBg };
            var homeFlow = CreateRibbonFlow();
            homeFlow.Controls.Add(CreateRibbonGroup("Slides",
                MakeRibbonBtn("+ New Slide", (s, e) => AddSlide(), 84),
                MakeRibbonBtn("Duplicate", (s, e) => DuplicateSlide(), 72),
                MakeRibbonBtn("Delete", (s, e) => DeleteSlide(), 60)));
            homeFlow.Controls.Add(CreateRibbonGroup("Drawing",
                MakeRibbonBtn("+ Text Box", (s, e) => AddElement(ElementKind.TextBox), 80),
                MakeRibbonBtn("+ Rectangle", (s, e) => AddElement(ElementKind.Rectangle), 84),
                MakeRibbonBtn("+ Circle", (s, e) => AddElement(ElementKind.Ellipse), 66)));
            homeTab.Controls.Add(homeFlow);

            var insertTab = new TabPage("Insert") { BackColor = RibbonBg };
            var insertFlow = CreateRibbonFlow();
            insertFlow.Controls.Add(CreateRibbonGroup("Elements",
                MakeRibbonBtn("Text Box", (s, e) => AddElement(ElementKind.TextBox), 74),
                MakeRibbonBtn("Rectangle", (s, e) => AddElement(ElementKind.Rectangle), 78),
                MakeRibbonBtn("Circle", (s, e) => AddElement(ElementKind.Ellipse), 66)));
            insertTab.Controls.Add(insertFlow);

            var designTab = new TabPage("Design") { BackColor = RibbonBg };
            var designFlow = CreateRibbonFlow();
            designFlow.Controls.Add(CreateRibbonGroup("Slide Themes",
                MakeRibbonBtn("Clean White", (s, e) => SetSlideBackground(Color.White, Color.FromArgb(24, 24, 27)), 86),
                MakeRibbonBtn("Dark Slate", (s, e) => SetSlideBackground(Color.FromArgb(15, 23, 42), Color.White), 80),
                MakeRibbonBtn("Midnight Navy", (s, e) => SetSlideBackground(Color.FromArgb(23, 37, 84), Color.White), 96),
                MakeRibbonBtn("Warm Cream", (s, e) => SetSlideBackground(Color.FromArgb(254, 249, 239), Color.FromArgb(30, 30, 30)), 88),
                MakeRibbonBtn("Emerald", (s, e) => SetSlideBackground(Color.FromArgb(6, 78, 59), Color.White), 74)));
            designTab.Controls.Add(designFlow);

            var showTab = new TabPage("Slide Show") { BackColor = RibbonBg };
            var showFlow = CreateRibbonFlow();
            showFlow.Controls.Add(CreateRibbonGroup("Start Slide Show",
                MakeRibbonBtn("From Beginning (F5)", (s, e) => StartPresenter(0), 130),
                MakeRibbonBtn("From Current Slide", (s, e) => StartPresenter(_slideIndex), 126)));
            showTab.Controls.Add(showFlow);

            ribbon.TabPages.AddRange(new[] { fileTab, homeTab, insertTab, designTab, showTab });
            ribbon.SelectedTab = homeTab;

            // Left Slide Thumbnails
            var leftPanel = new Panel { Dock = DockStyle.Left, Width = 204, Padding = new Padding(8), BackColor = Color.FromArgb(248, 250, 252) };
            var leftTitle = new Label { Text = "Slide Thumbnails", Dock = DockStyle.Top, Height = 24, Font = new Font("Segoe UI", 9f, FontStyle.Bold) };
            _slideList = new ListBox
            {
                Dock = DockStyle.Fill,
                DrawMode = DrawMode.OwnerDrawFixed,
                ItemHeight = 104,
                BorderStyle = BorderStyle.None,
                BackColor = Color.FromArgb(248, 250, 252)
            };
            _slideList.DrawItem += OnDrawSlideThumbnail;
            _slideList.SelectedIndexChanged += (s, e) =>
            {
                if (_slideList.SelectedIndex >= 0 && _slideList.SelectedIndex != _slideIndex)
                {
                    _slideIndex = _slideList.SelectedIndex;
                    _selectedElemIndex = -1;
                    SyncInspector();
                    SyncNotes();
                    UpdateStatusCounts();
                    _canvas.Invalidate();
                }
            };
            leftPanel.Controls.Add(_slideList);
            leftPanel.Controls.Add(leftTitle);

            // Right Format Element Inspector
            var rightPanel = new Panel { Dock = DockStyle.Right, Width = 248, Padding = new Padding(12), BackColor = Color.FromArgb(248, 250, 252) };
            var inspTitle = new Label { Text = "Format Element", Dock = DockStyle.Top, Height = 24, Font = new Font("Segoe UI", 9f, FontStyle.Bold) };
            var txtLbl = new Label { Text = "Text:", Top = 40, Left = 12, Width = 220 };
            _elemTextBox = new TextBox { Top = 62, Left = 12, Width = 222, Height = 90, Multiline = true, ScrollBars = ScrollBars.Vertical };
            _elemTextBox.TextChanged += (s, e) =>
            {
                if (_syncing) return;
                var el = CurrentElement;
                if (el == null) return;
                el.Text = _elemTextBox.Text;
                MarkDirty();
                _canvas.Invalidate();
                _slideList.Invalidate();
            };

            var fontLbl = new Label { Text = "Font Size:", Top = 164, Left = 12, Width = 80 };
            _fontSizeBox = new NumericUpDown { Top = 160, Left = 96, Width = 70, Minimum = 8, Maximum = 96, Value = 24 };
            _fontSizeBox.ValueChanged += (s, e) =>
            {
                if (_syncing) return;
                var el = CurrentElement;
                if (el == null) return;
                el.FontSize = (float)_fontSizeBox.Value;
                MarkDirty();
                _canvas.Invalidate();
            };

            _boldBox = new CheckBox { Text = "Bold", Top = 194, Left = 12, Width = 80 };
            _boldBox.CheckedChanged += (s, e) =>
            {
                if (_syncing) return;
                var el = CurrentElement;
                if (el == null) return;
                el.Bold = _boldBox.Checked;
                MarkDirty();
                _canvas.Invalidate();
            };

            var textColorBtn = new Button { Text = "Text Color", Top = 228, Left = 12, Width = 106 };
            textColorBtn.Click += (s, e) => PickElementColor(true);
            var fillColorBtn = new Button { Text = "Fill Color", Top = 228, Left = 126, Width = 106 };
            fillColorBtn.Click += (s, e) => PickElementColor(false);

            var delElemBtn = new Button { Text = "Delete Element", Top = 270, Left = 12, Width = 220 };
            delElemBtn.Click += (s, e) => DeleteSelectedElement();

            rightPanel.Controls.AddRange(new Control[]
            {
                inspTitle, txtLbl, _elemTextBox, fontLbl, _fontSizeBox, _boldBox,
                textColorBtn, fillColorBtn, delElemBtn
            });

            // Center Slide Canvas + Bottom Notes
            var centerContainer = new Panel { Dock = DockStyle.Fill };
            var notesPanel = new Panel { Dock = DockStyle.Bottom, Height = 88, Padding = new Padding(12, 4, 12, 6), BackColor = Color.FromArgb(241, 245, 249) };
            var notesLbl = new Label { Text = "Speaker Notes", Dock = DockStyle.Top, Height = 18, Font = new Font("Segoe UI", 8f, FontStyle.Bold), ForeColor = Color.DimGray };
            _notesBox = new TextBox { Dock = DockStyle.Fill, Multiline = true, ScrollBars = ScrollBars.Vertical, Font = new Font("Segoe UI", 9f) };
            _notesBox.TextChanged += (s, e) =>
            {
                if (_syncing || CurrentSlide == null) return;
                CurrentSlide.Notes = _notesBox.Text;
                MarkDirty();
            };
            notesPanel.Controls.Add(_notesBox);
            notesPanel.Controls.Add(notesLbl);

            _canvas = new DoubleBufferedPanel { Dock = DockStyle.Fill, BackColor = Color.FromArgb(226, 232, 240) };
            _canvas.Paint += OnCanvasPaint;
            _canvas.MouseDown += OnCanvasMouseDown;
            _canvas.MouseMove += OnCanvasMouseMove;
            _canvas.MouseUp += OnCanvasMouseUp;
            _canvas.Resize += (s, e) => _canvas.Invalidate();

            centerContainer.Controls.Add(_canvas);
            centerContainer.Controls.Add(notesPanel);

            var status = new StatusStrip { BackColor = PptOrange, ForeColor = Color.White };
            _statusLabel = new ToolStripStatusLabel("Ready · Pure Native MS PowerPoint Experience") { ForeColor = Color.White };
            _slideCountLabel = new ToolStripStatusLabel("Slide 1 of 2") { Spring = true, TextAlign = ContentAlignment.MiddleRight, ForeColor = Color.White };
            status.Items.AddRange(new ToolStripItem[] { _statusLabel, _slideCountLabel });

            Controls.Add(centerContainer);
            Controls.Add(rightPanel);
            Controls.Add(leftPanel);
            Controls.Add(ribbon);
            Controls.Add(topBar);
            Controls.Add(status);

            KeyDown += (s, e) =>
            {
                if (e.KeyCode == Keys.F5)
                    StartPresenter(e.Shift ? _slideIndex : 0);
            };

            InitDefaultDeck();
            FormClosing += (s, e) =>
            {
                if (!ConfirmDiscard()) e.Cancel = true;
            };
        }

        private static Button CreateTopButton(string text, int left, EventHandler onClick, int width = 50)
        {
            var btn = new Button
            {
                Text = text,
                Left = left,
                Top = 7,
                Width = width,
                Height = 24,
                FlatStyle = FlatStyle.Flat,
                ForeColor = Color.White,
                BackColor = Color.FromArgb(209, 88, 56),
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
            group.Paint += (s, e) => e.Graphics.DrawLine(Pens.LightGray, group.Width - 1, 4, group.Width - 1, group.Height - 4);
            var row = new FlowLayoutPanel { Dock = DockStyle.Top, Height = 42, AutoSize = true, FlowDirection = FlowDirection.LeftToRight, WrapContents = false };
            row.Controls.AddRange(controls);
            var lbl = new Label { Text = title, Dock = DockStyle.Bottom, Height = 16, TextAlign = ContentAlignment.MiddleCenter, ForeColor = Color.DimGray, Font = new Font("Segoe UI", 7.5f) };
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
            btn.FlatAppearance.MouseOverBackColor = Color.FromArgb(254, 226, 226);
            btn.Click += onClick;
            return btn;
        }

        private void OnDrawSlideThumbnail(object sender, DrawItemEventArgs e)
        {
            if (e.Index < 0 || e.Index >= _deck.Slides.Count) return;
            e.Graphics.FillRectangle(new SolidBrush(Color.FromArgb(248, 250, 252)), e.Bounds);

            bool selected = (e.State & DrawItemState.Selected) == DrawItemState.Selected;
            var thumbRect = new RectangleF(e.Bounds.X + 24, e.Bounds.Y + 8, 152, 86);
            RenderSlide(e.Graphics, _deck.Slides[e.Index], thumbRect, -1);

            if (selected)
            {
                using (var pen = new Pen(PptOrange, 2.5f))
                    e.Graphics.DrawRectangle(pen, thumbRect.X, thumbRect.Y, thumbRect.Width, thumbRect.Height);
            }
            using (var f = new Font("Segoe UI", 8.5f, selected ? FontStyle.Bold : FontStyle.Regular))
                e.Graphics.DrawString((e.Index + 1).ToString(), f, Brushes.DimGray, e.Bounds.X + 4, e.Bounds.Y + 8);
        }

        private SlideData CurrentSlide
        {
            get { return (_deck != null && _slideIndex >= 0 && _slideIndex < _deck.Slides.Count) ? _deck.Slides[_slideIndex] : null; }
        }

        private SlideElement CurrentElement
        {
            get
            {
                var slide = CurrentSlide;
                if (slide == null || _selectedElemIndex < 0 || _selectedElemIndex >= slide.Elements.Count) return null;
                return slide.Elements[_selectedElemIndex];
            }
        }

        private void InitDefaultDeck()
        {
            _deck = new DeckData();
            _deck.Slides.Add(CreateTitleSlide("swainOffice PowerPoint", "Click to edit title, add shapes, pick themes, and press F5 to present."));
            _deck.Slides.Add(CreateTitleSlide("100% Pure Native Windows", "Zero browser, zero sign-in — fast GDI+ presentation studio."));
            _slideIndex = 0;
            _selectedElemIndex = -1;
            _currentPath = null;
            _dirty = false;
            RefreshSlideList();
            SyncInspector();
            SyncNotes();
            UpdateStatusCounts();
            UpdateTitle();
        }

        private static SlideData CreateTitleSlide(string title, string subtitle)
        {
            return new SlideData
            {
                Title = title,
                BackgroundArgb = Color.White.ToArgb(),
                Elements = new List<SlideElement>
                {
                    new SlideElement
                    {
                        Kind = ElementKind.TextBox,
                        X = 70, Y = 140, Width = 820, Height = 90,
                        Text = title,
                        FontSize = 36f, Bold = true,
                        TextColorArgb = Color.FromArgb(24, 24, 27).ToArgb(),
                        FillColorArgb = Color.Transparent.ToArgb()
                    },
                    new SlideElement
                    {
                        Kind = ElementKind.TextBox,
                        X = 70, Y = 250, Width = 820, Height = 100,
                        Text = subtitle,
                        FontSize = 20f, Bold = false,
                        TextColorArgb = Color.FromArgb(82, 82, 91).ToArgb(),
                        FillColorArgb = Color.Transparent.ToArgb()
                    }
                }
            };
        }

        private void UpdateTitle()
        {
            var name = string.IsNullOrEmpty(_currentPath) ? "Presentation1" : Path.GetFileName(_currentPath);
            var title = string.Format("{0}{1} - swainOffice PowerPoint", name, _dirty ? "*" : "");
            Text = title;
            _headerTitle.Text = title;
        }

        private void UpdateStatusCounts()
        {
            _slideCountLabel.Text = string.Format("Slide {0} of {1}", _slideIndex + 1, _deck.Slides.Count);
        }

        private void MarkDirty()
        {
            _dirty = true;
            UpdateTitle();
        }

        private void RefreshSlideList()
        {
            _slideList.Items.Clear();
            for (int i = 0; i < _deck.Slides.Count; i++)
                _slideList.Items.Add(i + 1);
            if (_slideIndex >= 0 && _slideIndex < _slideList.Items.Count)
                _slideList.SelectedIndex = _slideIndex;
            UpdateStatusCounts();
            _canvas.Invalidate();
        }

        private void SyncNotes()
        {
            _syncing = true;
            _notesBox.Text = CurrentSlide != null ? (CurrentSlide.Notes ?? string.Empty) : string.Empty;
            _syncing = false;
        }

        private void SyncInspector()
        {
            _syncing = true;
            var el = CurrentElement;
            bool has = el != null;
            _elemTextBox.Enabled = has;
            _fontSizeBox.Enabled = has;
            _boldBox.Enabled = has;
            if (!has)
                _elemTextBox.Text = string.Empty;
            else
            {
                _elemTextBox.Text = el.Text ?? string.Empty;
                _fontSizeBox.Value = Math.Max(8, Math.Min(96, (decimal)el.FontSize));
                _boldBox.Checked = el.Bold;
            }
            _syncing = false;
        }

        private RectangleF GetSlideViewport(Size hostSize)
        {
            float pad = 28f;
            float availW = Math.Max(100f, hostSize.Width - pad * 2);
            float availH = Math.Max(100f, hostSize.Height - pad * 2);
            float scale = Math.Min(availW / SlideW, availH / SlideH);
            float w = SlideW * scale;
            float h = SlideH * scale;
            return new RectangleF((hostSize.Width - w) / 2f, (hostSize.Height - h) / 2f, w, h);
        }

        private PointF ScreenToSlide(Point pt)
        {
            var vp = GetSlideViewport(_canvas.ClientSize);
            return new PointF((pt.X - vp.X) / (vp.Width / SlideW), (pt.Y - vp.Y) / (vp.Height / SlideH));
        }

        private void OnCanvasPaint(object sender, PaintEventArgs e)
        {
            var slide = CurrentSlide;
            if (slide == null) return;
            RenderSlide(e.Graphics, slide, GetSlideViewport(_canvas.ClientSize), _selectedElemIndex);
        }

        internal static void RenderSlide(Graphics g, SlideData slide, RectangleF viewport, int selectedIndex)
        {
            g.SmoothingMode = SmoothingMode.AntiAlias;
            using (var shadow = new SolidBrush(Color.FromArgb(35, 0, 0, 0)))
                g.FillRectangle(shadow, viewport.X + 3, viewport.Y + 4, viewport.Width, viewport.Height);
            using (var bgBrush = new SolidBrush(Color.FromArgb(slide.BackgroundArgb)))
                g.FillRectangle(bgBrush, viewport);
            g.DrawRectangle(Pens.LightGray, viewport.X, viewport.Y, viewport.Width, viewport.Height);

            float scale = viewport.Width / SlideW;
            var state = g.Save();
            g.TranslateTransform(viewport.X, viewport.Y);
            g.ScaleTransform(scale, scale);

            for (int i = 0; i < slide.Elements.Count; i++)
            {
                var el = slide.Elements[i];
                var rect = new RectangleF(el.X, el.Y, el.Width, el.Height);
                var fillColor = Color.FromArgb(el.FillColorArgb);
                if (fillColor.A > 0)
                {
                    using (var fill = new SolidBrush(fillColor))
                    {
                        if (el.Kind == ElementKind.Ellipse) g.FillEllipse(fill, rect);
                        else g.FillRectangle(fill, rect);
                    }
                }
                if (!string.IsNullOrEmpty(el.Text))
                {
                    using (var font = new Font("Segoe UI", el.FontSize > 0 ? el.FontSize : 18f, el.Bold ? FontStyle.Bold : FontStyle.Regular))
                    using (var txtBrush = new SolidBrush(Color.FromArgb(el.TextColorArgb)))
                    using (var fmt = new StringFormat { Alignment = StringAlignment.Near, LineAlignment = StringAlignment.Near })
                        g.DrawString(el.Text, font, txtBrush, rect, fmt);
                }
                if (i == selectedIndex)
                {
                    using (var pen = new Pen(PptOrange, 2f) { DashStyle = DashStyle.Dash })
                        g.DrawRectangle(pen, rect.X, rect.Y, rect.Width, rect.Height);
                    g.FillRectangle(new SolidBrush(PptOrange), rect.Right - 6, rect.Bottom - 6, 12, 12);
                }
            }
            g.Restore(state);
        }

        private void OnCanvasMouseDown(object sender, MouseEventArgs e)
        {
            var slide = CurrentSlide;
            if (slide == null || e.Button != MouseButtons.Left) return;
            var pt = ScreenToSlide(e.Location);

            if (_selectedElemIndex >= 0 && _selectedElemIndex < slide.Elements.Count)
            {
                var sel = slide.Elements[_selectedElemIndex];
                if (new RectangleF(sel.X + sel.Width - 10, sel.Y + sel.Height - 10, 20, 20).Contains(pt))
                {
                    _resizing = true;
                    return;
                }
            }

            _selectedElemIndex = -1;
            for (int i = slide.Elements.Count - 1; i >= 0; i--)
            {
                var el = slide.Elements[i];
                if (new RectangleF(el.X, el.Y, el.Width, el.Height).Contains(pt))
                {
                    _selectedElemIndex = i;
                    _dragging = true;
                    _dragOffset = new PointF(pt.X - el.X, pt.Y - el.Y);
                    break;
                }
            }
            SyncInspector();
            _canvas.Invalidate();
        }

        private void OnCanvasMouseMove(object sender, MouseEventArgs e)
        {
            var el = CurrentElement;
            if (el == null) return;
            var pt = ScreenToSlide(e.Location);
            if (_resizing)
            {
                el.Width = Math.Max(40f, pt.X - el.X);
                el.Height = Math.Max(30f, pt.Y - el.Y);
                MarkDirty();
                _canvas.Invalidate();
            }
            else if (_dragging)
            {
                el.X = pt.X - _dragOffset.X;
                el.Y = pt.Y - _dragOffset.Y;
                MarkDirty();
                _canvas.Invalidate();
            }
        }

        private void OnCanvasMouseUp(object sender, MouseEventArgs e)
        {
            if (_dragging || _resizing) _slideList.Invalidate();
            _dragging = false;
            _resizing = false;
        }

        private void AddSlide()
        {
            _deck.Slides.Insert(_slideIndex + 1, CreateTitleSlide("New Slide", "Click to edit text or add shapes."));
            _slideIndex++;
            _selectedElemIndex = -1;
            MarkDirty();
            RefreshSlideList();
            SyncInspector();
            SyncNotes();
        }

        private void DuplicateSlide()
        {
            var cur = CurrentSlide;
            if (cur == null) return;
            var copy = new SlideData { Title = cur.Title, Notes = cur.Notes, BackgroundArgb = cur.BackgroundArgb };
            foreach (var el in cur.Elements)
            {
                copy.Elements.Add(new SlideElement
                {
                    Kind = el.Kind, X = el.X, Y = el.Y, Width = el.Width, Height = el.Height,
                    Text = el.Text, FontSize = el.FontSize, Bold = el.Bold,
                    TextColorArgb = el.TextColorArgb, FillColorArgb = el.FillColorArgb
                });
            }
            _deck.Slides.Insert(_slideIndex + 1, copy);
            _slideIndex++;
            MarkDirty();
            RefreshSlideList();
        }

        private void DeleteSlide()
        {
            if (_deck.Slides.Count <= 1) return;
            _deck.Slides.RemoveAt(_slideIndex);
            _slideIndex = Math.Max(0, _slideIndex - 1);
            _selectedElemIndex = -1;
            MarkDirty();
            RefreshSlideList();
            SyncInspector();
            SyncNotes();
        }

        private void AddElement(ElementKind kind)
        {
            var slide = CurrentSlide;
            if (slide == null) return;
            slide.Elements.Add(new SlideElement
            {
                Kind = kind,
                X = 120, Y = 160,
                Width = kind == ElementKind.TextBox ? 320 : 200,
                Height = kind == ElementKind.TextBox ? 80 : 140,
                Text = kind == ElementKind.TextBox ? "New Text Box" : string.Empty,
                FontSize = 22f,
                Bold = false,
                TextColorArgb = Color.FromArgb(24, 24, 27).ToArgb(),
                FillColorArgb = kind == ElementKind.TextBox ? Color.Transparent.ToArgb() : PptOrange.ToArgb()
            });
            _selectedElemIndex = slide.Elements.Count - 1;
            MarkDirty();
            SyncInspector();
            _canvas.Invalidate();
            _slideList.Invalidate();
        }

        private void DeleteSelectedElement()
        {
            var slide = CurrentSlide;
            if (slide == null || _selectedElemIndex < 0 || _selectedElemIndex >= slide.Elements.Count) return;
            slide.Elements.RemoveAt(_selectedElemIndex);
            _selectedElemIndex = -1;
            MarkDirty();
            SyncInspector();
            _canvas.Invalidate();
            _slideList.Invalidate();
        }

        private void PickElementColor(bool textColor)
        {
            var el = CurrentElement;
            if (el == null) return;
            using (var dlg = new ColorDialog { Color = Color.FromArgb(textColor ? el.TextColorArgb : el.FillColorArgb) })
            {
                if (dlg.ShowDialog(this) != DialogResult.OK) return;
                if (textColor) el.TextColorArgb = dlg.Color.ToArgb();
                else el.FillColorArgb = dlg.Color.ToArgb();
                MarkDirty();
                _canvas.Invalidate();
                _slideList.Invalidate();
            }
        }

        private void SetSlideBackground(Color bg, Color defaultText)
        {
            var slide = CurrentSlide;
            if (slide == null) return;
            slide.BackgroundArgb = bg.ToArgb();
            foreach (var el in slide.Elements)
                if (el.Kind == ElementKind.TextBox) el.TextColorArgb = defaultText.ToArgb();
            MarkDirty();
            _canvas.Invalidate();
            _slideList.Invalidate();
        }

        private void StartPresenter(int startIndex)
        {
            if (_deck.Slides.Count == 0) return;
            using (var presenter = new PresenterForm(_deck, startIndex))
                presenter.ShowDialog(this);
        }

        private bool ConfirmDiscard()
        {
            if (!_dirty) return true;
            var res = MessageBox.Show(this, "Save changes to the presentation before continuing?",
                "swainOffice PowerPoint", MessageBoxButtons.YesNoCancel, MessageBoxIcon.Question);
            if (res == DialogResult.Cancel) return false;
            if (res == DialogResult.Yes) return SaveDeck();
            return true;
        }

        private void NewDeck()
        {
            if (!ConfirmDiscard()) return;
            InitDefaultDeck();
            _statusLabel.Text = "New presentation created";
        }

        private void OpenDeck()
        {
            if (!ConfirmDiscard()) return;
            using (var dlg = new OpenFileDialog { Filter = "swainOffice Deck (*.swainppt)|*.swainppt|All Files (*.*)|*.*" })
            {
                if (dlg.ShowDialog(this) != DialogResult.OK) return;
                var ser = new XmlSerializer(typeof(DeckData));
                using (var fs = File.OpenRead(dlg.FileName))
                    _deck = (DeckData)ser.Deserialize(fs);
                _slideIndex = 0;
                _selectedElemIndex = -1;
                _currentPath = dlg.FileName;
                _dirty = false;
                RefreshSlideList();
                SyncInspector();
                SyncNotes();
                UpdateTitle();
                _statusLabel.Text = "Opened " + Path.GetFileName(_currentPath);
            }
        }

        private bool SaveDeck()
        {
            if (string.IsNullOrEmpty(_currentPath)) return SaveDeckAs();
            WriteDeck(_currentPath);
            return true;
        }

        private bool SaveDeckAs()
        {
            using (var dlg = new SaveFileDialog
            {
                Filter = "swainOffice Deck (*.swainppt)|*.swainppt",
                FileName = string.IsNullOrEmpty(_currentPath) ? "Presentation1.swainppt" : Path.GetFileName(_currentPath)
            })
            {
                if (dlg.ShowDialog(this) != DialogResult.OK) return false;
                _currentPath = dlg.FileName;
                WriteDeck(_currentPath);
                return true;
            }
        }

        private void WriteDeck(string path)
        {
            var ser = new XmlSerializer(typeof(DeckData));
            using (var fs = File.Create(path))
                ser.Serialize(fs, _deck);
            _dirty = false;
            UpdateTitle();
            _statusLabel.Text = "Saved " + Path.GetFileName(path);
        }
    }

    internal sealed class DoubleBufferedPanel : Panel
    {
        public DoubleBufferedPanel() { DoubleBuffered = true; }
    }

    internal sealed class PresenterForm : Form
    {
        private readonly DeckData _deck;
        private int _index;

        public PresenterForm(DeckData deck, int startIndex)
        {
            _deck = deck;
            _index = Math.Max(0, Math.Min(deck.Slides.Count - 1, startIndex));
            FormBorderStyle = FormBorderStyle.None;
            WindowState = FormWindowState.Maximized;
            BackColor = Color.Black;
            DoubleBuffered = true;
            KeyPreview = true;

            KeyDown += (s, e) =>
            {
                if (e.KeyCode == Keys.Escape) Close();
                else if (e.KeyCode == Keys.Right || e.KeyCode == Keys.Space || e.KeyCode == Keys.Enter) NextSlide();
                else if (e.KeyCode == Keys.Left) PrevSlide();
            };
            MouseDown += (s, e) =>
            {
                if (e.Button == MouseButtons.Left) NextSlide();
                else if (e.Button == MouseButtons.Right) PrevSlide();
            };
        }

        private void NextSlide()
        {
            if (_index + 1 < _deck.Slides.Count) { _index++; Invalidate(); }
            else Close();
        }

        private void PrevSlide()
        {
            if (_index > 0) { _index--; Invalidate(); }
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            float scale = Math.Min(ClientSize.Width / 960f, ClientSize.Height / 540f);
            float w = 960f * scale;
            float h = 540f * scale;
            var vp = new RectangleF((ClientSize.Width - w) / 2f, (ClientSize.Height - h) / 2f, w, h);
            PowerPointForm.RenderSlide(e.Graphics, _deck.Slides[_index], vp, -1);
        }
    }
}
