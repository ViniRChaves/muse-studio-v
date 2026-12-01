# Instalador do Muse Studio V

`InstalarNexus.cs` é um instalador WinForms autónomo (sem dependências externas) compilado com o compilador C# do .NET Framework, presente em qualquer Windows 10/11.

## Compilar (reproduzível)

```bat
C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe /target:winexe /out:"Instalar Muse Studio V.exe" /reference:System.Windows.Forms.dll /reference:System.Drawing.dll InstalarNexus.cs
```

## Como funciona

- **Origem:** a pasta `App` ao lado do instalador (a saída de `src/tools/build-dist.js`). Sem a pasta `App`, o instalador mostra o erro e, em modo silencioso, termina com código **2**.
- **Destino:** `%LOCALAPPDATA%\Programs\Muse Studio Nexus` (derivado de `Environment.GetFolderPath` — nenhum caminho de máquina está gravado no código).
- **Atalhos:** Ambiente de Trabalho e Menu Iniciar, com o ícone `nexus.ico` da própria instalação; remove o atalho legado "Muse Studio Nexus".
- **Desinstalação:** regista `HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\MuseStudioNexus` (DisplayVersion acompanha a versão de `src/package.json`).
- **Dados preservados:** os dados vivem em `%APPDATA%\muse-studio` e nunca são tocados pelo instalador.
- **Modo silencioso:** `Instalar Muse Studio V.exe /auto` — códigos de saída: **0** sucesso, **2** pasta `App` em falta, **3** erro (por exemplo, aplicação em execução com arquivos bloqueados: feche todas as instâncias antes).
