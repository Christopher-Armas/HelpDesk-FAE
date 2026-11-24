; Páginas propias del instalador del HelpDesk (pedidos de Christopher, 2026-11-19). Las incluye
; electron-builder.yml (nsis.include).
; 1. "HelpDesk TI ya esta instalado" (al inicio): si ya hay una instalacion, muestra su version y
;    deja elegir "Reparar o reinstalar" (conserva la configuracion, los datos y el registro de
;    errores) o "Desinstalar" (abre el desinstalador y cierra este asistente). Si encuentra la
;    instalacion vieja de un clic (solo para el usuario, versiones 1.0.0 de prueba), la quita sola
;    antes de instalar, para que no queden dos.
; No pregunta el tipo de PC. Conserva la metadata de instalaciones anteriores o usa cliente.
; La preparacion de conexion queda en una pantalla separada para TICs dentro del programa.
; En las actualizaciones (instalacion silenciosa, /S) estas paginas no aparecen y nada de esto se
; toca.

!ifndef BUILD_UNINSTALLER
  !include nsDialogs.nsh
  !include LogicLib.nsh

  Var HdRol
  Var HdServidor
  Var HdDesinstalar
  Var HdVersionInstalada
  Var HdOpcionReparar
  Var HdOpcionQuitar

  ; Clave de "Aplicaciones" de Windows donde electron-builder anota la instalacion
  !define HD_CLAVE_DESINSTALAR "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}"
  !define HD_CLAVE_PROPIA "Software\HelpDesk TI"

  Function HdPaginaMantenimiento
    ; Conservar la metadata de la instalacion anterior sin preguntar al personal
    ReadRegStr $HdRol HKLM "${HD_CLAVE_PROPIA}" "Rol"
    ReadRegStr $HdServidor HKLM "${HD_CLAVE_PROPIA}" "Servidor"
    ${If} $HdRol == ""
      StrCpy $HdRol "tecnico"
      StrCpy $HdServidor ""
    ${EndIf}

    ; Instalacion vieja de un clic, solo para este usuario: se quita sola antes de seguir
    ReadRegStr $0 HKCU "${HD_CLAVE_DESINSTALAR}" "QuietUninstallString"
    ${If} $0 != ""
      MessageBox MB_ICONINFORMATION|MB_OK "Se encontró una instalación anterior del HelpDesk solo para este usuario. Se quitará antes de instalar (la configuración no se borra)."
      ExecWait $0
    ${EndIf}

    ReadRegStr $HdDesinstalar HKLM "${HD_CLAVE_DESINSTALAR}" "UninstallString"
    ${If} $HdDesinstalar == ""
      Abort ; No hay nada instalado: esta página no se muestra
    ${EndIf}
    ReadRegStr $HdVersionInstalada HKLM "${HD_CLAVE_DESINSTALAR}" "DisplayVersion"

    GetDlgItem $0 $HWNDPARENT 1037
    SendMessage $0 ${WM_SETTEXT} 0 "STR:HelpDesk TI ya está instalado"
    GetDlgItem $0 $HWNDPARENT 1038
    SendMessage $0 ${WM_SETTEXT} 0 "STR:Versión instalada: $HdVersionInstalada. Esta es la ${VERSION}."
    nsDialogs::Create 1018
    Pop $0
    ${If} $0 == error
      Abort
    ${EndIf}

    ${NSD_CreateLabel} 0 0 100% 12u "¿Qué desea hacer?"
    Pop $0
    ${NSD_CreateRadioButton} 0 18u 100% 12u "Reparar o reinstalar"
    Pop $HdOpcionReparar
    ${NSD_CreateLabel} 12u 31u 95% 26u "Vuelve a copiar el programa (si algo se dañó o para pasar a esta versión). Se conservan la configuración, los datos y el registro de errores."
    Pop $0
    ${NSD_CreateRadioButton} 0 62u 100% 12u "Desinstalar HelpDesk TI"
    Pop $HdOpcionQuitar
    ${NSD_CreateLabel} 12u 75u 95% 26u "Quita el programa de esta PC. La base de datos y la configuración no se borran."
    Pop $0
    ${NSD_Check} $HdOpcionReparar
    nsDialogs::Show
  FunctionEnd

  Function HdPaginaMantenimientoSalir
    ${NSD_GetState} $HdOpcionQuitar $1
    ${If} $1 == ${BST_CHECKED}
      MessageBox MB_ICONQUESTION|MB_YESNO "¿Desinstalar HelpDesk TI de esta PC?" IDYES +2
      Abort
      Exec $HdDesinstalar
      Quit
    ${EndIf}
  FunctionEnd

!endif

!macro customWelcomePage
  Page custom HdPaginaMantenimiento HdPaginaMantenimientoSalir
!macroend

!macro customInstall
  ${If} $HdRol != ""
    FileOpen $0 "$INSTDIR\rol-instalacion.json" w
    FileWrite $0 '{"rol":"$HdRol","servidor":"$HdServidor"}'
    FileClose $0
    WriteRegStr HKLM "${HD_CLAVE_PROPIA}" "Rol" "$HdRol"
    WriteRegStr HKLM "${HD_CLAVE_PROPIA}" "Servidor" "$HdServidor"
  ${EndIf}
!macroend
