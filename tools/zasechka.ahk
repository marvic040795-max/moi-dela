#Requires AutoHotkey v2.0
#SingleInstance Force
; «Засечка» из любого окна: нажимаешь сочетание -> скрипт переключается на
; виджет «Сейчас по плану» и нажимает в нём F8 (скрытая клавиша виджета, открывает форму «Что делал?»).

; Сочетание. Win+ё. Другие варианты:
;   "^!SC029" = Ctrl+Alt+ё     "F13" / "ScrollLock" / "Pause" = отдельная клавиша
; Чистое «ё» нельзя: оно перестанет печататься везде.
HK := "#SC029"

; Название окна виджета (title в weekplan.js)
WIN_TITLE := "Сейчас по плану"

SetTitleMatchMode 2
Hotkey HK, Zasechka

Zasechka(*) {
    hwnd := WinExist(WIN_TITLE)
    if !hwnd {
        TrayTip "Виджет не открыт. Открой его кнопкой 🪟 в «Плане недели».", "Засечка", 0x10
        return
    }
    WinActivate hwnd
    if !WinWaitActive(hwnd, , 1) {
        TrayTip "Не удалось переключиться на виджет.", "Засечка", 0x10
        return
    }
    Sleep 80
    SendEvent "{F8}"   ; скрытая клавиша виджета «Засечка»
}
