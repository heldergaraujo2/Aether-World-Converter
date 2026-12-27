InterfaceController = {}

local MainProcInterface_Handle = {}
function MainProcInterface()
	for i in pairs(MainProcInterface_Handle) do
		MainProcInterface_Handle[i].callback()
	end
end
function InterfaceController.MainProcInterface(callback)
	MainProcInterface_Handle[callback] = { callback = callback }
end

local MainProcWorldKey_Handle = {}
function MainProcWorldKey(key)
	for i in pairs(MainProcWorldKey_Handle) do
		MainProcWorldKey_Handle[i].callback(key)
	end
end
function InterfaceController.MainProcWorldKey(callback)
	MainProcWorldKey_Handle[callback] = { callback = callback }
end

local InterfaceClickEvent_Handle = {}
function InterfaceClickEvent()
	for i in pairs(InterfaceClickEvent_Handle) do
		InterfaceClickEvent_Handle[i].callback()
	end
end
function InterfaceController.InterfaceClickEvent(callback)
	InterfaceClickEvent_Handle[callback] = { callback = callback }
end

local InterfaceClickRightEvent_Handle = {}
function InterfaceClickRightEvent()
	for i in pairs(InterfaceClickRightEvent_Handle) do
		InterfaceClickRightEvent_Handle[i].callback()
	end
end
function InterfaceController.InterfaceClickRightEvent(callback)
	InterfaceClickRightEvent_Handle[callback] = { callback = callback }
end

local ScrollMouse_Handle = {}
function ScrollMouse(Direction)
	for i in pairs(ScrollMouse_Handle) do
		ScrollMouse_Handle[i].callback(Direction)
	end
end
function InterfaceController.ScrollMouse(callback)
	ScrollMouse_Handle[callback] = { callback = callback }
end

local ClientProtocol_Handle = {}
function ClientProtocol(Packet, PacketName)
	for i in pairs(ClientProtocol_Handle) do
		ClientProtocol_Handle[i].callback(Packet, PacketName)
	end
end
function InterfaceController.ClientProtocol(callback)
	ClientProtocol_Handle[callback] = { callback = callback }
end


local PlayerDraw_Handle = {}
function PlayerDraw()
	for i in pairs(PlayerDraw_Handle) do
		PlayerDraw_Handle[i].callback()
	end
end
function InterfaceController.PlayerDraw(callback)
	PlayerDraw_Handle[callback] = { callback = callback }
end
-- Load Definitions
OpenFolder("Definitions")

-- Load Custom Script
OpenFile("Customs/Config/Example.lua")
OpenFile("Customs/System/Example.lua")


return InterfaceController