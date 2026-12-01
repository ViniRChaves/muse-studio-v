// Instalador do Muse Studio V (WinForms, sem dependencias externas).
// Copia a pasta "App" (ao lado do instalador) para %LOCALAPPDATA%\Programs\Muse Studio Nexus,
// cria atalhos (Ambiente de Trabalho e Menu Iniciar) com o icone proprio e regista
// a desinstalacao basica. Modo silencioso: argumento /auto (instala e termina).
using System;
using System.IO;
using System.Windows.Forms;
using System.Diagnostics;
using Microsoft.Win32;

public class InstalarNexus : Form
{
    private ProgressBar bar;
    private Label status;
    private Button btn;
    private CheckBox launch;
    private bool auto;
    private string SourceDir { get { return Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "App"); } }
    private string TargetDir { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Muse Studio Nexus"); } }

    public InstalarNexus(bool autoMode)
    {
        auto = autoMode;
        Text = "Instalar Muse Studio V";
        Width = 520; Height = 240; FormBorderStyle = FormBorderStyle.FixedDialog; MaximizeBox = false;
        var title = new Label { Text = "Muse Studio V", Font = new System.Drawing.Font("Segoe UI", 14, System.Drawing.FontStyle.Bold), Left = 20, Top = 16, Width = 460 };
        var desc = new Label { Text = "Instala em: " + TargetDir + "\nSeus projetos, sessões e configurações são preservados (mesma pasta de dados).", Left = 20, Top = 52, Width = 470, Height = 34 };
        bar = new ProgressBar { Left = 20, Top = 96, Width = 470, Height = 18, Style = ProgressBarStyle.Continuous };
        status = new Label { Text = "Pronto.", Left = 20, Top = 122, Width = 470 };
        launch = new CheckBox { Text = "Abrir o Muse Studio V ao terminar", Checked = true, Left = 20, Top = 148, Width = 300 };
        btn = new Button { Text = "Instalar", Left = 380, Top = 144, Width = 110, Height = 30 };
        btn.Click += (s, e) => DoInstall();
        Controls.AddRange(new Control[] { title, desc, bar, status, launch, btn });
        if (auto) { Shown += (s, e) => DoInstall(); }
    }

    private void CleanTarget(string dst)
    {
        if (!Directory.Exists(dst)) return;
        foreach (var f in Directory.GetFiles(dst)) { try { File.Delete(f); } catch { } }
        foreach (var d in Directory.GetDirectories(dst)) { try { Directory.Delete(d, true); } catch { } }
    }

    private void CopyAll(string src, string dst)
    {
        Directory.CreateDirectory(dst);
        foreach (var f in Directory.GetFiles(src)) { File.Copy(f, Path.Combine(dst, Path.GetFileName(f)), true); }
        foreach (var d in Directory.GetDirectories(src)) { CopyAll(d, Path.Combine(dst, Path.GetFileName(d))); }
    }

    private void Shortcut(string folder, string exe, string icon)
    {
        var shellType = Type.GetTypeFromProgID("WScript.Shell");
        dynamic shell = Activator.CreateInstance(shellType);
        try { string legacy = Path.Combine(folder, "Muse Studio Nexus.lnk"); if (File.Exists(legacy)) File.Delete(legacy); } catch { }
        string linkPath = Path.Combine(folder, "Muse Studio V.lnk");
        dynamic link = shell.CreateShortcut(linkPath);
        link.TargetPath = exe; link.WorkingDirectory = Path.GetDirectoryName(exe); link.IconLocation = icon; link.Description = "Muse Studio V — Develop without limits.";
        link.Save();
    }

    private void DoInstall()
    {
        btn.Enabled = false;
        try
        {
            if (!Directory.Exists(SourceDir)) { status.Text = "Pasta 'App' nao encontrada ao lado do instalador."; if (auto) Environment.Exit(2); return; }
            status.Text = "A copiar arquivos..."; bar.Value = 30; Application.DoEvents();
            CleanTarget(TargetDir);
            CopyAll(SourceDir, TargetDir);
            bar.Value = 75; status.Text = "A criar atalhos..."; Application.DoEvents();
            string exe = Path.Combine(TargetDir, "Muse Studio V.exe");
            string icon = Path.Combine(TargetDir, "nexus.ico");
            Shortcut(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), exe, icon);
            string startMenu = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.StartMenu), "Programs");
            Shortcut(startMenu, exe, icon);
            using (var k = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\MuseStudioNexus"))
            { k.SetValue("DisplayName", "Muse Studio V"); k.SetValue("DisplayVersion", "6.2.1"); k.SetValue("InstallLocation", TargetDir); k.SetValue("UninstallString", "cmd /c rmdir /s /q \"" + TargetDir + "\""); }
            bar.Value = 100; status.Text = "Instalação concluída.";
            if (auto) { Environment.Exit(0); }
            if (launch.Checked && File.Exists(exe)) Process.Start(exe);
            btn.Text = "Fechar"; btn.Enabled = true; btn.Click += (s, e) => Close();
        }
        catch (Exception ex) { status.Text = "Erro: " + ex.Message; if (auto) Environment.Exit(3); btn.Enabled = true; }
    }

    [STAThread]
    public static void Main(string[] args)
    {
        Application.EnableVisualStyles();
        bool auto = Array.Exists(args, a => a.Equals("/auto", StringComparison.OrdinalIgnoreCase));
        Application.Run(new InstalarNexus(auto));
    }
}
