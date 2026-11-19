; Página "Tipo de PC" del instalador del HelpDesk (2026-11-19, pedido de Christopher).
; Va después de elegir la carpeta. Pregunta si la PC es de técnico o es la PC servidor
; (administrador) y, para la de técnico, la IP del servidor. Lo deja en rol-instalacion.json junto
; al programa (sin claves: el instalador no las puede cifrar). La primera vez que se abre, el
; HelpDesk muestra la Configuración inicial con eso ya marcado y pide ahí la clave de conexión.
; En las actualizaciones (instalación silenciosa, /S) esta página no aparece y el archivo no se
; toca. La incluye electron-builder.yml (nsis.include).

!ifndef BUILD_UNINSTALLER
  !include nsDialogs.nsh
  !include LogicLib.nsh

  Var HdRol
  Var HdServidor
  Var HdOpcionTecnico
  Var HdOpcionServidor
  Var HdCampoIp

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

    ${NSD_CreateLabel} 0 76u 100% 10u "IP de la PC servidor (solo para PC de técnico):"
    Pop $0
    ${NSD_CreateText} 0 88u 50% 13u "192.168.0.246"
    Pop $HdCampoIp

    ${NSD_CreateLabel} 0 110u 100% 20u "La clave de conexión se pide la primera vez que se abre el HelpDesk."
    Pop $0

    ${NSD_OnClick} $HdOpcionTecnico HdAlCambiarRol
    ${NSD_OnClick} $HdOpcionServidor HdAlCambiarRol
    ${If} $HdRol == "servidor"
      ${NSD_Check} $HdOpcionServidor
      EnableWindow $HdCampoIp 0
    ${Else}
      ${NSD_Check} $HdOpcionTecnico
    ${EndIf}
    nsDialogs::Show
  FunctionEnd

  Function HdAlCambiarRol
    Pop $0
    ${NSD_GetState} $HdOpcionServidor $1
    ${If} $1 == ${BST_CHECKED}
      EnableWindow $HdCampoIp 0
    ${Else}
      EnableWindow $HdCampoIp 1
    ${EndIf}
  FunctionEnd

  Function HdPaginaRolSalir
    ${NSD_GetState} $HdOpcionServidor $1
    ${If} $1 == ${BST_CHECKED}
      StrCpy $HdRol "servidor"
      StrCpy $HdServidor "127.0.0.1"
    ${Else}
      StrCpy $HdRol "tecnico"
      ${NSD_GetText} $HdCampoIp $HdServidor
      ${If} $HdServidor == ""
        MessageBox MB_ICONEXCLAMATION|MB_OK "Escriba la IP de la PC servidor (por ejemplo, 192.168.0.246)."
        Abort
      ${EndIf}
    ${EndIf}
  FunctionEnd
!endif

!macro customPageAfterChangeDir
  Page custom HdPaginaRol HdPaginaRolSalir
!macroend

!macro customInstall
  ${If} $HdRol != ""
    FileOpen $0 "$INSTDIR\rol-instalacion.json" w
    FileWrite $0 '{"rol":"$HdRol","servidor":"$HdServidor"}'
    FileClose $0
  ${EndIf}
!macroend
