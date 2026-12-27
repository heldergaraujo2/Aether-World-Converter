ExempleScript = {}

function ExempleScript.Init()
	if ExempleScript_Enabled then	
		InterfaceController.MainProcInterface(ExempleScript.Interface)
		InterfaceController.MainProcWorldKey(ExempleScript.KeyListener)
		InterfaceController.InterfaceClickEvent(ExempleScript.ClickEvent)
	end
end

function ExempleScript.Interface()
	if UICustomInterface == ExempleScript_WindowID then
		-- Do something
	end	
end

function ExempleScript.KeyListener(key)
	if UICustomInterface == ExempleScript_WindowID then
		-- Do something
	end	
end

function ExempleScript.ClickEvent()
	if UICustomInterface == ExempleScript_WindowID then
		-- Do something
	end	
end

ExempleScript.Init()

return ExempleScript