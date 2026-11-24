; Páginas propias del instalador del HelpDesk (pedidos de Christopher, 2026-11-19). Las incluye
; electron-builder.yml (nsis.include).
; 1. "HelpDesk TI ya está instalado" (al inicio): si ya hay una instalación, muestra su versión y
;    deja elegir "Reparar o reinstalar" (conserva la configuración, los datos y el registro de
;    errores) o "Desinstalar" (abre el desinstalador y cierra este asistente). Si encuentra la
;    instalación vieja de un clic (solo para el usuario, versiones 1.0.0 de prueba), la quita sola
;    antes de instalar, para que no queden dos.
; 2. "Tipo de PC" (después de elegir la carpeta): PC de técnico (con la IP del servidor) o PC
;    servidor (administrador). No se pregunta la IP del servidor: nadie en la oficina la sabe y el
;    HelpDesk la busca solo en la red. Queda en rol-instalacion.json junto al programa y en el
;    registro (HKLM\Software\HelpDesk TI), sin claves: el instalador no las puede cifrar. La
;    primera vez que se abre, el HelpDesk muestra la Configuración inicial con eso ya marcado y pide
;    ahí la clave de conexión. Al reparar, vuelve marcado lo que se eligió antes.
; En las actualizaciones (instalación silenciosa, /S) estas páginas no aparecen y nada de esto se
; toca.

!ifndef BUILD_UNINSTALLER
  !include nsDialogs.nsh
  !include LogicLib.nsh

  Var HdRol
  Var HdServidor
  Var HdOpcionTecnico
  Var HdOpcionServidor
  Var HdDesinstalar
  Var HdVersionInstalada
  Var HdOpcionReparar
  Var HdOpcionQuitar

  ; Clave de "Aplicaciones" de Windows donde electron-builder anota la instalación
  !define HD_CLAVE_DESINSTALAR "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_APP_KEY}"
  !define HD_CLAVE_PROPIA "Software\HelpDesk TI"

  Function HdPaginaMantenimiento
    ; Lo que se eligió en la instalación anterior, para la página Tipo de PC
    ReadRegStr $HdRol HKLM "${HD_CLAVE_PROPIA}" "Rol"
    ReadRegStr $HdServidor HKLM "${HD_CLAVE_PROPIA}" "Servidor"

    ; Instalación vieja de un clic, solo para este usuario: se quita sola antes de seguir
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

  Function HdPaginaRol
    ; Título de la página (arriba, en la franja blanca del asistente)
    GetDlgItem $0 $HWNDPARENT 1037
    SendMessage $0 ${WM_SETTEXT} 0 "STR:Tipo de PC"
    GetDlgItem $0 $HWNDPARENT 1038
    SendMessage $0 ${WM_SETTEXT} 0 "STR:Elija cómo se va a usar el HelpDesk en esta PC."
    nsDialogs::Create 1018
    Pop $0
    ${If} $0 == error
      Abort
    ${EndIf}

    ${NSD_CreateRadioButton} 0 0 100% 12u "PC de técnico"
    Pop $HdOpcionTecnico
    ${NSD_CreateLabel} 12u 13u 95% 18u "Se conecta a la PC servidor para registrar y atender tickets."
    Pop $0

    ${NSD_CreateRadioButton} 0 36u 100% 12u "PC servidor (administrador)"
    Pop $HdOpcionServidor
    ${NSD_CreateLabel} 12u 49u 95% 18u "Aquí está la base de datos. Tiene además el backup y la restauración."
    Pop $0


    ${NSD_CreateLabel} 0 80u 100% 30u "La PC servidor se busca sola en la red. La clave de conexión se pide la primera vez que se abre el HelpDesk."
    Pop $0

    ${If} $HdRol == "servidor"
      ${NSD_Check} $HdOpcionServidor
    ${Else}
      ${NSD_Check} $HdOpcionTecnico
    ${EndIf}
    nsDialogs::Show
  FunctionEnd

  Function HdPaginaRolSalir
    ${NSD_GetState} $HdOpcionServidor $1
    ${If} $1 == ${BST_CHECKED}
      StrCpy $HdRol "servidor"
      StrCpy $HdServidor "127.0.0.1"
    ${Else}
      StrCpy $HdRol "tecnico"
      StrCpy $HdServidor ""
    ${EndIf}
  FunctionEnd
!endif

!macro customWelcomePage
  Page custom HdPaginaMantenimiento HdPaginaMantenimientoSalir
!macroend

!macro customPageAfterChangeDir
  Page custom HdPaginaRol HdPaginaRolSalir
!macroend

!macro customInstall
  ${If} $HdRol != ""
    FileOpen $0 "$INSTDIR\rol-instalacion.json" w
    FileWrite $0 '{"rol":"$HdRol","servidor":"$HdServidor"}'
    FileClose $0
    WriteRegStr HKLM "${HD_CLAVE_PROPIA}" "Rol" "$HdRol"
    WriteRegStr HKLM "${HD_CLAVE_PROPIA}" "Servidor" "$HdServidor"
  ${EndIf}

  ; Certificado de firma de la oficina, "TICs FAE" (2026-11-19, scripts/crear_certificado_firma.ps1):
  ; se deja confiado en esta PC para que Windows muestre "Editor comprobado: TICs FAE" al pedir
  ; permiso. Solo sirve para firmar programas y no puede crear otros certificados. También en las
  ; actualizaciones (no hace daño volver a ponerlo). Si todavía no se creó, no se hace nada.
  !if /FileExists "${BUILD_RESOURCES_DIR}\certificado_firma.cer"
    InitPluginsDir
    File "/oname=$PLUGINSDIR\certificado_firma.cer" "${BUILD_RESOURCES_DIR}\certificado_firma.cer"
    nsExec::ExecToLog '"$SYSDIR\certutil.exe" -f -addstore Root "$PLUGINSDIR\certificado_firma.cer"'
    Pop $0
    nsExec::ExecToLog '"$SYSDIR\certutil.exe" -f -addstore TrustedPublisher "$PLUGINSDIR\certificado_firma.cer"'
    Pop $0
  !endif
!macroend

; Al desinstalar de verdad (no al actualizar) se quita la confianza en el certificado
!macro customUnInstall
  ${ifNot} ${isUpdated}
    nsExec::ExecToLog '"$SYSDIR\certutil.exe" -delstore TrustedPublisher "TICs FAE"'
    Pop $0
    nsExec::ExecToLog '"$SYSDIR\certutil.exe" -delstore Root "TICs FAE"'
    Pop $0
  ${endIf}
!macroend
