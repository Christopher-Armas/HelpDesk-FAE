; Páginas propias del instalador del HelpDesk. Las incluye
; electron-builder.yml (nsis.include).
; 1. Si ya hay una instalacion (al inicio), compara su version con la de este instalador:
;    - mas vieja: "Hay una version nueva", con "Actualizar" marcado. Actualizar es solo abrir el
;      .exe nuevo, Siguiente e Instalar (la carpeta viene puesta: la de siempre).
;    - la misma: "Reparar o reinstalar".
;    - mas nueva: avisa antes de volver a una version anterior.
;    En los tres casos se conservan la configuracion, los datos y el registro de errores, y se
;    puede elegir "Desinstalar" (abre el desinstalador y cierra este asistente). Si encuentra la
;    instalacion vieja de un clic (solo para el usuario, versiones 1.0.0 de prueba), la quita sola
;    antes de instalar, para que no queden dos.
; No pregunta el tipo de PC. Conserva la metadata de instalaciones anteriores o usa cliente.
; La preparacion de conexion queda en una pantalla separada para TICs dentro del programa.
; En las actualizaciones (instalacion silenciosa, /S) estas paginas no aparecen y nada de esto se
; toca.

!ifndef BUILD_UNINSTALLER
  !include nsDialogs.nsh
  !include LogicLib.nsh
  !include WordFunc.nsh

  Var HdRol
  Var HdServidor
  Var HdDesinstalar
  Var HdVersionInstalada
  Var HdOpcionReparar
  Var HdOpcionQuitar
  ; Resultado de comparar versiones: 0 igual, 1 la instalada es mas nueva, 2 esta es mas nueva
  Var HdComparacion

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
    ${VersionCompare} "$HdVersionInstalada" "${VERSION}" $HdComparacion

    ; Titulo, opcion principal y su explicacion segun la version instalada
    ${If} $HdComparacion == 2
      StrCpy $1 "Hay una versión nueva del HelpDesk TI"
      StrCpy $2 "Actualizar a la versión ${VERSION}"
      StrCpy $3 "Instala la versión nueva en la misma carpeta. Se conservan la configuración, los datos y el registro de errores. Si el HelpDesk está abierto, se cierra y se vuelve a abrir al terminar."
    ${ElseIf} $HdComparacion == 1
      StrCpy $1 "Ya tiene una versión más nueva"
      StrCpy $2 "Volver a la versión ${VERSION} (anterior)"
      StrCpy $3 "Solo si TICs lo indica. Se conservan la configuración, los datos y el registro de errores."
    ${Else}
      StrCpy $1 "HelpDesk TI ya está instalado"
      StrCpy $2 "Reparar o reinstalar"
      StrCpy $3 "Vuelve a copiar el programa (si algo se dañó). Se conservan la configuración, los datos y el registro de errores."
    ${EndIf}

    GetDlgItem $0 $HWNDPARENT 1037
    SendMessage $0 ${WM_SETTEXT} 0 "STR:$1"
    GetDlgItem $0 $HWNDPARENT 1038
    SendMessage $0 ${WM_SETTEXT} 0 "STR:Versión instalada: $HdVersionInstalada. Esta es la ${VERSION}."
    nsDialogs::Create 1018
    Pop $0
    ${If} $0 == error
      Abort
    ${EndIf}

    ${NSD_CreateLabel} 0 0 100% 12u "¿Qué desea hacer?"
    Pop $0
    ${NSD_CreateRadioButton} 0 18u 100% 12u "$2"
    Pop $HdOpcionReparar
    ${NSD_CreateLabel} 12u 31u 95% 26u "$3"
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
    ${If} $HdComparacion == 1
      MessageBox MB_ICONEXCLAMATION|MB_YESNO "Esta PC tiene la versión $HdVersionInstalada, más nueva que esta (${VERSION}). ¿Volver a la versión anterior?" IDYES +2
      Abort
    ${EndIf}
    ; Si el HelpDesk esta abierto (de cualquier usuario), se cierra antes de seguir: abierto bloquea
    ; sus archivos y el desinstalador de la version anterior falla ("No se puede cerrar helpdesk-ti",
    ; "Fallo al desinstalar archivos antiguos", visto el 2026-11-25). El instalador ya tiene permiso
    ; de administrador, asi que puede cerrarlo.
    nsExec::Exec '"$SYSDIR\taskkill.exe" /F /T /IM helpdesk-ti.exe'
    Pop $0
    Sleep 1500
  FunctionEnd


!endif

!macro customWelcomePage
  Page custom HdPaginaMantenimiento HdPaginaMantenimientoSalir
  ; No se salta la pagina de la carpeta: saltarla con "Siguiente" (0x408) al mostrarla hacia que se
  ; desinstalara la version anterior sin instalar la nueva (visto en la oficina el 2026-11-25).
!macroend

!macro customInstall
  ; Desde donde se instalo: ahi busca el asistente del servidor el instalador de PostgreSQL y de ahi
  ; saca la copia para las demas PCs (prepararServidor.ts)
  FileOpen $0 "$INSTDIR\origen-instalacion.txt" w
  FileWriteUTF16LE $0 "$EXEPATH"
  FileClose $0
  ; Conexion del servidor de esta institucion, si viene junto al instalador. Es publica, sin claves.
  ; Va en Archivos comunes: solo la cambia un administrador y no se borra al actualizar.
  ; En la PC servidor (preparacion.json) no se toca: tiene la suya.
  ${If} ${FileExists} "$EXEDIR\helpdesk-conexion.json"
  ${AndIfNot} ${FileExists} "$COMMONFILES64\HelpDesk TI\preparacion.json"
    CreateDirectory "$COMMONFILES64\HelpDesk TI"
    CopyFiles /SILENT "$EXEDIR\helpdesk-conexion.json" "$COMMONFILES64\HelpDesk TI\conexion-publica.json"
  ${EndIf}
  ${If} $HdRol != ""
    FileOpen $0 "$INSTDIR\rol-instalacion.json" w
    FileWrite $0 '{"rol":"$HdRol","servidor":"$HdServidor"}'
    FileClose $0
    WriteRegStr HKLM "${HD_CLAVE_PROPIA}" "Rol" "$HdRol"
    WriteRegStr HKLM "${HD_CLAVE_PROPIA}" "Servidor" "$HdServidor"
  ${EndIf}
!macroend
