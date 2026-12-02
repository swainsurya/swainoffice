using System;
using System.Collections.Generic;
using System.Data;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Windows.Forms;

namespace SwainOffice.NativeExcel
{
    internal static class Program
    {
        [STAThread]
        private static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new ExcelForm());
        }
    }

    public sealed class SheetModel
    {
        public string Name;
        public string[,] Formulas;

        public SheetModel(string name, int rows, int cols)
        {
            Name = name;
            Formulas = new string[rows, cols];
        }
    }

    public sealed class ExcelForm : Form
    {
        private const int ColCount = 26;
        private const int RowCount = 100;
        private static readonly Color ExcelGreen = Color.FromArgb(16, 124, 65);
        private static readonly Color RibbonBg = Color.FromArgb(243, 243, 243);

        private readonly DataGridView _grid;
        private readonly Label _cellAddrLabel;
        private readonly TextBox _formulaBar;
        private readonly Label _headerTitle;
        private readonly FlowLayoutPanel _sheetTabsPanel;
        private readonly ToolStripStatusLabel _statusLabel;
        private readonly ToolStripStatusLabel _calcLabel;

        private readonly List<SheetModel> _sheets = new List<SheetModel>();
        private int _activeSheetIndex;
        private string _currentPath;
        private bool _dirty;
        private bool _updatingCells;

        public ExcelForm()
        {
            Text = "Book1 - swainOffice Excel";
            Width = 1240;
            Height = 800;
            MinimumSize = new Size(860, 560);
            StartPosition = FormStartPosition.CenterScreen;

            _sheets.Add(new SheetModel("Sheet1", RowCount, ColCount));
            _sheets.Add(new SheetModel("Sheet2", RowCount, ColCount));
            _sheets.Add(new SheetModel("Sheet3", RowCount, ColCount));

            // MS Excel Green Top Bar
            var topBar = new Panel
            {
                Dock = DockStyle.Top,
                Height = 38,
                BackColor = ExcelGreen,
                Padding = new Padding(10, 4, 10, 4)
            };
            var brandBadge = new Label
            {
                Text = "X",
                Width = 26,
                Height = 26,
                Left = 10,
                Top = 6,
                TextAlign = ContentAlignment.MiddleCenter,
                BackColor = Color.White,
                ForeColor = ExcelGreen,
                Font = new Font("Segoe UI", 11f, FontStyle.Bold)
            };
            var qaSave = CreateTopButton("Save", 46, (s, e) => SaveCsv());
            var qaClear = CreateTopButton("Clear", 100, (s, e) => ClearSelected());

            _headerTitle = new Label
            {
                Text = "Book1 - swainOffice Excel",
                ForeColor = Color.White,
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold),
                AutoSize = false,
                TextAlign = ContentAlignment.MiddleCenter,
                Dock = DockStyle.Fill
            };
            topBar.Controls.Add(_headerTitle);
            topBar.Controls.Add(brandBadge);
            topBar.Controls.Add(qaSave);
            topBar.Controls.Add(qaClear);
            brandBadge.BringToFront();
            qaSave.BringToFront();
            qaClear.BringToFront();

            // MS Excel Ribbon
            var ribbon = new TabControl
            {
                Dock = DockStyle.Top,
                Height = 106,
                Font = new Font("Segoe UI", 9f),
                Padding = new Point(14, 4)
            };

            var fileTab = new TabPage("File") { BackColor = RibbonBg };
            var fileFlow = CreateRibbonFlow();
            fileFlow.Controls.Add(CreateRibbonGroup("Workbook",
                MakeRibbonBtn("New", (s, e) => NewWorkbook(), 54),
                MakeRibbonBtn("Open CSV...", (s, e) => OpenCsv(), 82),
                MakeRibbonBtn("Save CSV", (s, e) => SaveCsv(), 72),
                MakeRibbonBtn("Save As...", (s, e) => SaveCsvAs(), 72)));
            fileTab.Controls.Add(fileFlow);

            var homeTab = new TabPage("Home") { BackColor = RibbonBg };
            var homeFlow = CreateRibbonFlow();
            homeFlow.Controls.Add(CreateRibbonGroup("Font & Color",
                MakeRibbonBtn("B", (s, e) => ToggleBoldSelection(), 32, FontStyle.Bold),
                MakeRibbonBtn("Text Color", (s, e) => PickSelectionColor(true), 76),
                MakeRibbonBtn("Fill Color", (s, e) => PickSelectionColor(false), 72)));
            homeFlow.Controls.Add(CreateRibbonGroup("Alignment",
                MakeRibbonBtn("Left", (s, e) => SetSelectionAlign(DataGridViewContentAlignment.MiddleLeft), 48),
                MakeRibbonBtn("Center", (s, e) => SetSelectionAlign(DataGridViewContentAlignment.MiddleCenter), 56),
                MakeRibbonBtn("Right", (s, e) => SetSelectionAlign(DataGridViewContentAlignment.MiddleRight), 52)));
            homeFlow.Controls.Add(CreateRibbonGroup("Number",
                MakeRibbonBtn("$ Currency", (s, e) => FormatSelectionNumber("C2"), 82),
                MakeRibbonBtn("% Percent", (s, e) => FormatSelectionNumber("P1"), 78)));
            homeFlow.Controls.Add(CreateRibbonGroup("Editing",
                MakeRibbonBtn("Clear Cells", (s, e) => ClearSelected(), 78)));
            homeTab.Controls.Add(homeFlow);

            var formulasTab = new TabPage("Formulas") { BackColor = RibbonBg };
            var formulasFlow = CreateRibbonFlow();
            formulasFlow.Controls.Add(CreateRibbonGroup("Function Library",
                MakeRibbonBtn("AutoSum", (s, e) => InsertFormulaTemplate("=SUM(A1:A5)"), 74),
                MakeRibbonBtn("AVERAGE", (s, e) => InsertFormulaTemplate("=AVERAGE(A1:A5)"), 78),
                MakeRibbonBtn("MIN", (s, e) => InsertFormulaTemplate("=MIN(A1:A5)"), 52),
                MakeRibbonBtn("MAX", (s, e) => InsertFormulaTemplate("=MAX(A1:A5)"), 52),
                MakeRibbonBtn("COUNT", (s, e) => InsertFormulaTemplate("=COUNT(A1:A5)"), 64)));
            formulasTab.Controls.Add(formulasFlow);

            var dataTab = new TabPage("Data") { BackColor = RibbonBg };
            var dataFlow = CreateRibbonFlow();
            dataFlow.Controls.Add(CreateRibbonGroup("Sort",
                MakeRibbonBtn("Sort A -> Z", (s, e) => SortCurrentColumn(true), 84),
                MakeRibbonBtn("Sort Z -> A", (s, e) => SortCurrentColumn(false), 84)));
            dataTab.Controls.Add(dataFlow);

            var viewTab = new TabPage("View") { BackColor = RibbonBg };
            var viewFlow = CreateRibbonFlow();
            viewFlow.Controls.Add(CreateRibbonGroup("Show",
                MakeRibbonBtn("Toggle Gridlines", (s, e) =>
                {
                    _grid.CellBorderStyle = _grid.CellBorderStyle == DataGridViewCellBorderStyle.Single
                        ? DataGridViewCellBorderStyle.None
                        : DataGridViewCellBorderStyle.Single;
                }, 110)));
            viewTab.Controls.Add(viewFlow);

            ribbon.TabPages.AddRange(new[] { fileTab, homeTab, formulasTab, dataTab, viewTab });
            ribbon.SelectedTab = homeTab;

            // Formula Bar
            var formulaPanel = new Panel
            {
                Dock = DockStyle.Top,
                Height = 32,
                Padding = new Padding(6, 4, 6, 4),
                BackColor = Color.FromArgb(248, 250, 252)
            };
            _cellAddrLabel = new Label
            {
                Text = "A1",
                Width = 64,
                Dock = DockStyle.Left,
                TextAlign = ContentAlignment.MiddleCenter,
                BorderStyle = BorderStyle.FixedSingle,
                BackColor = Color.White,
                Font = new Font("Consolas", 9.5f, FontStyle.Bold)
            };
            var fxLabel = new Label
            {
                Text = "fx",
                Width = 30,
                Dock = DockStyle.Left,
                TextAlign = ContentAlignment.MiddleCenter,
                Font = new Font("Segoe UI", 9.5f, FontStyle.Italic),
                ForeColor = ExcelGreen
            };
            _formulaBar = new TextBox { Dock = DockStyle.Fill, Font = new Font("Consolas", 10f) };
            _formulaBar.KeyDown += OnFormulaBarKeyDown;
            formulaPanel.Controls.Add(_formulaBar);
            formulaPanel.Controls.Add(fxLabel);
            formulaPanel.Controls.Add(_cellAddrLabel);

            _grid = new DataGridView
            {
                Dock = DockStyle.Fill,
                AllowUserToAddRows = false,
                AllowUserToDeleteRows = false,
                RowHeadersWidth = 54,
                BackgroundColor = Color.White,
                GridColor = Color.FromArgb(217, 226, 236),
                Font = new Font("Calibri", 10.5f),
                SelectionMode = DataGridViewSelectionMode.CellSelect
            };
            _grid.DefaultCellStyle.SelectionBackColor = Color.FromArgb(220, 252, 231);
            _grid.DefaultCellStyle.SelectionForeColor = Color.Black;
            _grid.ColumnHeadersDefaultCellStyle.BackColor = Color.FromArgb(241, 245, 249);
            _grid.ColumnHeadersDefaultCellStyle.Font = new Font("Segoe UI", 9f, FontStyle.Bold);
            _grid.EnableHeadersVisualStyles = false;

            for (int c = 0; c < ColCount; c++)
            {
                var colName = ((char)('A' + c)).ToString();
                _grid.Columns.Add(colName, colName);
                _grid.Columns[c].Width = 96;
                _grid.Columns[c].SortMode = DataGridViewColumnSortMode.NotSortable;
            }
            _grid.Rows.Add(RowCount);
            for (int r = 0; r < RowCount; r++)
                _grid.Rows[r].HeaderCell.Value = (r + 1).ToString();

            _grid.CellEndEdit += OnCellEndEdit;
            _grid.SelectionChanged += OnGridSelectionChanged;

            // Bottom Sheet Tabs Bar
            _sheetTabsPanel = new FlowLayoutPanel
            {
                Dock = DockStyle.Bottom,
                Height = 30,
                BackColor = Color.FromArgb(238, 242, 246),
                Padding = new Padding(8, 2, 8, 2),
                FlowDirection = FlowDirection.LeftToRight,
                WrapContents = false
            };
            RebuildSheetTabs();

            var status = new StatusStrip { BackColor = ExcelGreen, ForeColor = Color.White };
            _statusLabel = new ToolStripStatusLabel("Ready · Pure Native MS Excel Experience") { ForeColor = Color.White };
            _calcLabel = new ToolStripStatusLabel("Count: 0 | Sum: 0") { Spring = true, TextAlign = ContentAlignment.MiddleRight, ForeColor = Color.White };
            status.Items.AddRange(new ToolStripItem[] { _statusLabel, _calcLabel });

            Controls.Add(_grid);
            Controls.Add(formulaPanel);
            Controls.Add(ribbon);
            Controls.Add(topBar);
            Controls.Add(_sheetTabsPanel);
            Controls.Add(status);

            FormClosing += (s, e) =>
            {
                if (!ConfirmDiscard()) e.Cancel = true;
            };
        }

        private string[,] ActiveFormulas
        {
            get { return _sheets[_activeSheetIndex].Formulas; }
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
                BackColor = Color.FromArgb(22, 148, 79),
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
            btn.FlatAppearance.MouseOverBackColor = Color.FromArgb(220, 252, 231);
            btn.Click += onClick;
            return btn;
        }

        private void RebuildSheetTabs()
        {
            _sheetTabsPanel.Controls.Clear();
            for (int i = 0; i < _sheets.Count; i++)
            {
                int idx = i;
                bool active = idx == _activeSheetIndex;
                var btn = new Button
                {
                    Text = _sheets[i].Name,
                    Height = 24,
                    Width = 74,
                    FlatStyle = FlatStyle.Flat,
                    BackColor = active ? Color.White : Color.FromArgb(226, 232, 240),
                    ForeColor = active ? ExcelGreen : Color.FromArgb(51, 65, 85),
                    Font = new Font("Segoe UI", 8.5f, active ? FontStyle.Bold : FontStyle.Regular),
                    Margin = new Padding(2, 1, 2, 1)
                };
                btn.FlatAppearance.BorderColor = active ? ExcelGreen : Color.Silver;
                btn.Click += (s, e) => SwitchSheet(idx);
                _sheetTabsPanel.Controls.Add(btn);
            }
            var addBtn = new Button
            {
                Text = "+",
                Height = 24,
                Width = 28,
                FlatStyle = FlatStyle.Flat,
                BackColor = Color.White,
                ForeColor = ExcelGreen,
                Font = new Font("Segoe UI", 9.5f, FontStyle.Bold),
                Margin = new Padding(4, 1, 2, 1)
            };
            addBtn.Click += (s, e) =>
            {
                _sheets.Add(new SheetModel("Sheet" + (_sheets.Count + 1), RowCount, ColCount));
                SwitchSheet(_sheets.Count - 1);
            };
            _sheetTabsPanel.Controls.Add(addBtn);
        }

        private void SwitchSheet(int index)
        {
            _activeSheetIndex = index;
            _updatingCells = true;
            for (int r = 0; r < RowCount; r++)
                for (int c = 0; c < ColCount; c++)
                    _grid.Rows[r].Cells[c].Value = ActiveFormulas[r, c];
            _updatingCells = false;
            RecalculateAll();
            RebuildSheetTabs();
            OnGridSelectionChanged(this, EventArgs.Empty);
        }

        private void UpdateTitle()
        {
            var name = string.IsNullOrEmpty(_currentPath) ? "Book1" : Path.GetFileName(_currentPath);
            var title = string.Format("{0}{1} - swainOffice Excel", name, _dirty ? "*" : "");
            Text = title;
            _headerTitle.Text = title;
        }

        private void OnGridSelectionChanged(object sender, EventArgs e)
        {
            if (_grid.CurrentCell != null)
            {
                int r = _grid.CurrentCell.RowIndex;
                int c = _grid.CurrentCell.ColumnIndex;
                _cellAddrLabel.Text = string.Format("{0}{1}", (char)('A' + c), r + 1);
                var raw = ActiveFormulas[r, c];
                _formulaBar.Text = raw ?? (_grid.CurrentCell.Value != null ? _grid.CurrentCell.Value.ToString() : string.Empty);
            }

            double sum = 0;
            int count = 0;
            foreach (DataGridViewCell cell in _grid.SelectedCells)
            {
                double val;
                if (cell.Value != null && double.TryParse(cell.Value.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out val))
                {
                    sum += val;
                    count++;
                }
            }
            _calcLabel.Text = string.Format("Count: {0} | Sum: {1:G}", count, sum);
        }

        private void OnFormulaBarKeyDown(object sender, KeyEventArgs e)
        {
            if (e.KeyCode != Keys.Enter || _grid.CurrentCell == null) return;
            e.SuppressKeyPress = true;
            CommitCellInput(_grid.CurrentCell.RowIndex, _grid.CurrentCell.ColumnIndex, _formulaBar.Text);
        }

        private void OnCellEndEdit(object sender, DataGridViewCellEventArgs e)
        {
            if (_updatingCells || e.RowIndex < 0 || e.ColumnIndex < 0) return;
            var val = _grid.Rows[e.RowIndex].Cells[e.ColumnIndex].Value;
            CommitCellInput(e.RowIndex, e.ColumnIndex, val != null ? val.ToString() : string.Empty);
        }

        private void CommitCellInput(int row, int col, string input)
        {
            ActiveFormulas[row, col] = input;
            _dirty = true;
            UpdateTitle();
            RecalculateAll();
            OnGridSelectionChanged(this, EventArgs.Empty);
        }

        private void RecalculateAll()
        {
            _updatingCells = true;
            try
            {
                for (int r = 0; r < RowCount; r++)
                {
                    for (int c = 0; c < ColCount; c++)
                    {
                        var raw = ActiveFormulas[r, c];
                        if (raw == null) continue;
                        _grid.Rows[r].Cells[c].Value = raw.StartsWith("=")
                            ? EvaluateFormula(raw, new HashSet<string>())
                            : raw;
                    }
                }
            }
            finally
            {
                _updatingCells = false;
            }
        }

        private string EvaluateFormula(string formula, HashSet<string> visited)
        {
            try
            {
                var expr = formula.Substring(1).Trim();
                expr = Regex.Replace(expr, @"\b(SUM|AVG|AVERAGE|MIN|MAX|COUNT)\(([A-Z]\d+):([A-Z]\d+)\)", m =>
                {
                    var fn = m.Groups[1].Value.ToUpperInvariant();
                    var nums = GetRangeNumbers(m.Groups[2].Value, m.Groups[3].Value, visited);
                    if (fn == "COUNT") return nums.Count.ToString(CultureInfo.InvariantCulture);
                    if (nums.Count == 0) return "0";
                    if (fn == "SUM") { double s = 0; foreach (var n in nums) s += n; return s.ToString(CultureInfo.InvariantCulture); }
                    if (fn == "AVG" || fn == "AVERAGE") { double s = 0; foreach (var n in nums) s += n; return (s / nums.Count).ToString(CultureInfo.InvariantCulture); }
                    if (fn == "MIN") { double mn = nums[0]; foreach (var n in nums) if (n < mn) mn = n; return mn.ToString(CultureInfo.InvariantCulture); }
                    if (fn == "MAX") { double mx = nums[0]; foreach (var n in nums) if (n > mx) mx = n; return mx.ToString(CultureInfo.InvariantCulture); }
                    return "0";
                }, RegexOptions.IgnoreCase);

                expr = Regex.Replace(expr, @"\b([A-Z])(\d+)\b", m =>
                {
                    int col = char.ToUpperInvariant(m.Groups[1].Value[0]) - 'A';
                    int row = int.Parse(m.Groups[2].Value) - 1;
                    return GetCellNumericValue(row, col, visited).ToString(CultureInfo.InvariantCulture);
                }, RegexOptions.IgnoreCase);

                var dt = new DataTable();
                var result = dt.Compute(expr, string.Empty);
                return Convert.ToString(result, CultureInfo.InvariantCulture);
            }
            catch
            {
                return "#ERR";
            }
        }

        private List<double> GetRangeNumbers(string startRef, string endRef, HashSet<string> visited)
        {
            int c1 = char.ToUpperInvariant(startRef[0]) - 'A';
            int r1 = int.Parse(startRef.Substring(1)) - 1;
            int c2 = char.ToUpperInvariant(endRef[0]) - 'A';
            int r2 = int.Parse(endRef.Substring(1)) - 1;

            var list = new List<double>();
            for (int r = Math.Max(0, Math.Min(r1, r2)); r <= Math.Min(RowCount - 1, Math.Max(r1, r2)); r++)
                for (int c = Math.Max(0, Math.Min(c1, c2)); c <= Math.Min(ColCount - 1, Math.Max(c1, c2)); c++)
                {
                    double val;
                    if (TryGetCellNumericValue(r, c, visited, out val)) list.Add(val);
                }
            return list;
        }

        private double GetCellNumericValue(int row, int col, HashSet<string> visited)
        {
            double v;
            return TryGetCellNumericValue(row, col, visited, out v) ? v : 0;
        }

        private bool TryGetCellNumericValue(int row, int col, HashSet<string> visited, out double value)
        {
            value = 0;
            if (row < 0 || row >= RowCount || col < 0 || col >= ColCount) return false;
            var key = row + "," + col;
            if (visited.Contains(key)) return false;

            var raw = ActiveFormulas[row, col];
            string strVal;
            if (raw != null && raw.StartsWith("="))
            {
                visited.Add(key);
                strVal = EvaluateFormula(raw, visited);
                visited.Remove(key);
            }
            else
            {
                var cellVal = _grid.Rows[row].Cells[col].Value;
                strVal = raw ?? (cellVal != null ? cellVal.ToString() : string.Empty);
            }
            return double.TryParse(strVal, NumberStyles.Any, CultureInfo.InvariantCulture, out value);
        }

        private void FormatSelectionNumber(string format)
        {
            foreach (DataGridViewCell cell in _grid.SelectedCells)
            {
                double val;
                if (cell.Value != null && double.TryParse(cell.Value.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out val))
                    cell.Value = val.ToString(format, CultureInfo.CurrentCulture);
            }
        }

        private void SortCurrentColumn(bool ascending)
        {
            if (_grid.CurrentCell == null) return;
            int col = _grid.CurrentCell.ColumnIndex;
            var values = new List<string>();
            for (int r = 0; r < RowCount; r++)
            {
                var v = ActiveFormulas[r, col];
                if (!string.IsNullOrEmpty(v)) values.Add(v);
            }
            values.Sort((a, b) => ascending ? string.Compare(a, b, StringComparison.OrdinalIgnoreCase) : string.Compare(b, a, StringComparison.OrdinalIgnoreCase));
            for (int r = 0; r < RowCount; r++)
            {
                ActiveFormulas[r, col] = r < values.Count ? values[r] : null;
                _grid.Rows[r].Cells[col].Value = ActiveFormulas[r, col];
            }
            _dirty = true;
            UpdateTitle();
            RecalculateAll();
        }

        private void InsertFormulaTemplate(string formula)
        {
            if (_grid.CurrentCell == null) return;
            _formulaBar.Text = formula;
            _formulaBar.Focus();
            _formulaBar.Select(formula.IndexOf('(') + 1, formula.Length - formula.IndexOf('(') - 2);
        }

        private void ToggleBoldSelection()
        {
            foreach (DataGridViewCell cell in _grid.SelectedCells)
            {
                var current = cell.Style.Font ?? _grid.Font;
                cell.Style.Font = new Font(current.FontFamily, current.Size, current.Style ^ FontStyle.Bold);
            }
        }

        private void PickSelectionColor(bool foreground)
        {
            using (var dlg = new ColorDialog())
            {
                if (dlg.ShowDialog(this) != DialogResult.OK) return;
                foreach (DataGridViewCell cell in _grid.SelectedCells)
                {
                    if (foreground) cell.Style.ForeColor = dlg.Color;
                    else cell.Style.BackColor = dlg.Color;
                }
            }
        }

        private void SetSelectionAlign(DataGridViewContentAlignment align)
        {
            foreach (DataGridViewCell cell in _grid.SelectedCells)
                cell.Style.Alignment = align;
        }

        private void ClearSelected()
        {
            foreach (DataGridViewCell cell in _grid.SelectedCells)
            {
                ActiveFormulas[cell.RowIndex, cell.ColumnIndex] = null;
                cell.Value = null;
            }
            _dirty = true;
            UpdateTitle();
            RecalculateAll();
        }

        private bool ConfirmDiscard()
        {
            if (!_dirty) return true;
            var res = MessageBox.Show(this, "Save changes to the workbook before continuing?",
                "swainOffice Excel", MessageBoxButtons.YesNoCancel, MessageBoxIcon.Question);
            if (res == DialogResult.Cancel) return false;
            if (res == DialogResult.Yes) return SaveCsv();
            return true;
        }

        private void NewWorkbook()
        {
            if (!ConfirmDiscard()) return;
            _updatingCells = true;
            for (int r = 0; r < RowCount; r++)
                for (int c = 0; c < ColCount; c++)
                {
                    ActiveFormulas[r, c] = null;
                    _grid.Rows[r].Cells[c].Value = null;
                    _grid.Rows[r].Cells[c].Style = new DataGridViewCellStyle();
                }
            _updatingCells = false;
            _currentPath = null;
            _dirty = false;
            UpdateTitle();
            _statusLabel.Text = "New workbook created";
        }

        private void OpenCsv()
        {
            if (!ConfirmDiscard()) return;
            using (var dlg = new OpenFileDialog { Filter = "CSV Files (*.csv)|*.csv|All Files (*.*)|*.*" })
            {
                if (dlg.ShowDialog(this) != DialogResult.OK) return;
                var lines = File.ReadAllLines(dlg.FileName);
                NewWorkbook();
                _updatingCells = true;
                for (int r = 0; r < Math.Min(lines.Length, RowCount); r++)
                {
                    var cols = ParseCsvLine(lines[r]);
                    for (int c = 0; c < Math.Min(cols.Count, ColCount); c++)
                    {
                        ActiveFormulas[r, c] = cols[c];
                        _grid.Rows[r].Cells[c].Value = cols[c];
                    }
                }
                _updatingCells = false;
                _currentPath = dlg.FileName;
                _dirty = false;
                RecalculateAll();
                UpdateTitle();
                _statusLabel.Text = "Opened " + Path.GetFileName(_currentPath);
            }
        }

        private bool SaveCsv()
        {
            if (string.IsNullOrEmpty(_currentPath)) return SaveCsvAs();
            WriteCsv(_currentPath);
            return true;
        }

        private bool SaveCsvAs()
        {
            using (var dlg = new SaveFileDialog
            {
                Filter = "CSV Files (*.csv)|*.csv",
                FileName = string.IsNullOrEmpty(_currentPath) ? "Book1.csv" : Path.GetFileName(_currentPath)
            })
            {
                if (dlg.ShowDialog(this) != DialogResult.OK) return false;
                _currentPath = dlg.FileName;
                WriteCsv(_currentPath);
                return true;
            }
        }

        private void WriteCsv(string path)
        {
            int maxRow = 0, maxCol = 0;
            for (int r = 0; r < RowCount; r++)
                for (int c = 0; c < ColCount; c++)
                    if (!string.IsNullOrEmpty(ActiveFormulas[r, c]) || _grid.Rows[r].Cells[c].Value != null)
                    {
                        if (r > maxRow) maxRow = r;
                        if (c > maxCol) maxCol = c;
                    }

            var sb = new StringBuilder();
            for (int r = 0; r <= maxRow; r++)
            {
                for (int c = 0; c <= maxCol; c++)
                {
                    if (c > 0) sb.Append(',');
                    var val = ActiveFormulas[r, c] ?? (_grid.Rows[r].Cells[c].Value != null ? _grid.Rows[r].Cells[c].Value.ToString() : string.Empty);
                    if (val.Contains(",") || val.Contains("\"") || val.Contains("\n"))
                        sb.Append('"').Append(val.Replace("\"", "\"\"")).Append('"');
                    else
                        sb.Append(val);
                }
                sb.AppendLine();
            }
            File.WriteAllText(path, sb.ToString(), Encoding.UTF8);
            _dirty = false;
            UpdateTitle();
            _statusLabel.Text = "Saved " + Path.GetFileName(path);
        }

        private static List<string> ParseCsvLine(string line)
        {
            var result = new List<string>();
            var cur = new StringBuilder();
            bool inQuotes = false;
            for (int i = 0; i < line.Length; i++)
            {
                char ch = line[i];
                if (inQuotes)
                {
                    if (ch == '"' && i + 1 < line.Length && line[i + 1] == '"') { cur.Append('"'); i++; }
                    else if (ch == '"') inQuotes = false;
                    else cur.Append(ch);
                }
                else
                {
                    if (ch == '"') inQuotes = true;
                    else if (ch == ',') { result.Add(cur.ToString()); cur.Clear(); }
                    else cur.Append(ch);
                }
            }
            result.Add(cur.ToString());
            return result;
        }
    }
}
