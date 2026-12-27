--[[
player infos from client by ogocx
--]]


--[[
get index player
--]]
function GetPlayerIndex(indexStack)
	if indexStack == -1
	then
		return -1
	end
	
	return GetCharacterIndex(indexStack)
end

--[[
get stack player from index (gameserver)
--]]
function GetStackFromIndex(index)
	if index == -1
	then
		return -1
	end
	
	return GetCharacterStackFromIndex(index)
end

--[[
get name player
--]]
function GetPlayerName(indexStack)
	if indexStack == -1
	then
		return "not find"
	end
	
	return GetCharacterName(indexStack)
end

--[[
get level player
--]]
function GetPlayerLevel(indexStack)
	if indexStack == -1
	then
		return -1
	end
	
	return GetCharacterLevel(indexStack)
end

--[[
get skin player
--]]
function GetPlayerSkin(indexStack)
	if indexStack == -1
	then
		return -1
	end
	
	return GetCharacterSkin(indexStack)
end

--[[
get if player has live or "exists"
--]]
function GetPlayerLive(indexStack)
	if indexStack == -1
	then
		return -1
	end
	
	return GetCharacterLive(indexStack)
end

--[[
get stack player from name
--]]
function GetPlayerStack(name)
	for i =0, 399 do
		if GetPlayerLive(i) == 1
		then
			if GetPlayerName(i) == name
			then
				return i
			end
		end
	end
end