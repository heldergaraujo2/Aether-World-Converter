--[[
personagem:

UserMap() -> get number of map player
UserPositionX() -> get coordenate X
UserPositionY() -> get coordenate Y
UserGetHelper() -> get pet index -1 = doesn't have
UserGetWing() -> get wing index -1 = doesn't have
UserGetSword() -> get slot sword index -1 = doesn't have
UserGetShield() -> get slot shield index -1 = doesn't have
UserGetHelm() -> get helm index -1 = doesn't have
UserGetArmor() -> get armor index -1 = doesn't have
UserGetPants() -> get pants index -1 = doesn't have
UserGetGloves() -> get gloves index -1 = doesn't have
UserGetBoots() -> get boots index -1 = doesn't have
UserGetPendant() -> get pendant index -1 = doesn't have
UserGetRing1() -> get ring 1 index -1 = doesn't have
UserGetRing2() -> get ring 2 index -1 = doesn't have
UserGetLevel() -> get level character
UserGetClass() -> get class player
]]--


--[[

calc item index

]]--
function GET_ITEM(x, y)
	return x * 512 + y
end

--[[
Set descriptions itens

AddText (text , color number like description.txt, bold)
]]--

function SetDescriptionItem(ItemIndex, ItemLevel)
	--[[if ItemIndex == GET_ITEM(14, 14)
	then
		if UserMap() == 0
		then
			AddText("OgocX Lua", 1, 0)
		else
			AddText("OgocX Lua", 10, 0)
		end
		
		if UserPositionX() > 140 and UserPositionY() < 133
		then
			AddText("Funcionou", 1, 0)
		else
			AddText("Aguardando coordenada", 10, 0)
		end
		
		AddText("\n", 10, 0)
	end--]]
end
