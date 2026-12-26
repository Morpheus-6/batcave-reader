; Used by electron-builder. When updating a copy installed under the app's first name, put the new one in a
; folder with the current name; the old copy is then uninstalled from its own folder as usual.
!macro customInit
  !insertmacro GetDParameter $R0
  ${If} $R0 == ""
  ${AndIf} $perUserInstallationFolder != ""
    ${GetParent} "$perUserInstallationFolder" $R1
    StrCpy $INSTDIR "$R1\${APP_FILENAME}"
  ${EndIf}
!macroend
