OpenFolder("Definitions")

local CHAOS_MACHINE_CONFIG_COMB_SELECTION = {
	{ Combination = 1, CombinationSuccessRate = 100.0, CombinationName = "Set Dragon Knight - FULL" },
	{ Combination = 2, CombinationSuccessRate = 100.0, CombinationName = "Set Venon Mist - FULL" },
}

local CHAOS_MACHINE_CONFIG_COMB_INGREDIENTS = { }

CHAOS_MACHINE_CONFIG_COMB_INGREDIENTS[1] = {
	{ Level = -1, Quantity = 3, ItemIndex = GET_ITEM(12, 15), ItemName = "Jewel of Chaos" },
	{ Level = -1, Quantity = 2, ItemIndex = GET_ITEM(14, 14), ItemName = "Jewel of Soul" },
	{ Level = -1, Quantity = 8, ItemIndex = GET_ITEM(14, 13), ItemName = "Jewel of Bless" },
	{ Level = -1, Quantity = 4, ItemIndex = GET_ITEM(14, 16), ItemName = "Jewel of Life" },
	{ Level = -1, Quantity = 3, ItemIndex = GET_ITEM(14, 22), ItemName = "Jewel of Creation" },
	{ Level = -1, Quantity = 2, ItemIndex = GET_ITEM(0, 0), ItemName = "Kriss" },
	{ Level = -1, Quantity = 2, ItemIndex = GET_ITEM(7, 0), ItemName = "Bronze Helm" },
	{ Level = -1, Quantity = 2, ItemIndex = GET_ITEM(8, 0), ItemName = "Bronze Armor" },
	{ Level = -1, Quantity = 2, ItemIndex = GET_ITEM(9, 0), ItemName = "Bronze Pants" },
	{ Level = -1, Quantity = 2, ItemIndex = GET_ITEM(10, 0), ItemName = "Bronze Gloves" },
	{ Level = -1, Quantity = 2, ItemIndex = GET_ITEM(11, 0), ItemName = "Bronze Boots" },
}

CHAOS_MACHINE_CONFIG_COMB_INGREDIENTS[2] = {
	{ Level = -1, Quantity = 1, ItemIndex = GET_ITEM(12, 15), ItemName = "Jewel of Chaos" },
}


--[[
Config messages
--]]

local CHAOS_MACHINE_TEXTS = { }

CHAOS_MACHINE_TEXTS["Por"] = {
[1] = "Mixar itens", 
[2] = "Selecionar",
[3] = "Selecione a combinação desejada!",
[4] = "Combinação em andamento",
[5] = "Combinação bem sucedida",
[6] = "Combinação cancelada",
[7] = "Taxa de sucesso: %.2f",
[8] = "Itens necessários para combinação:",
[9] = "Seus itens:",
[10] = "Resultado da combinação:",
[11] = "Chaos Machine Genesis",
[12] = "Mixar itens",
[13] = "Falta itens para a combinação!",
[14] = "Este item não funciona nesta combinação!",
}

CHAOS_MACHINE_TEXTS["Eng"] = {
[1] = "Mix items",
[2] = "Select",
[3] = "Select the desired combination!",
[4] = "Combination in progress",
[5] = "Successful combination",
[6] = "Combination canceled",
[7] = "Success rate: %.2f",
[8] = "Items needed for combination:",
[9] = "Your items:",
[10] = "Result of the combination:",
[11] = "Chaos Machine Genesis",
[12] = "Mix items",
[13] = "Items are missing for the combination!",
[14] = "This item does not work in this combination!",
}

CHAOS_MACHINE_TEXTS["Spn"] = {
[1] = "Mezclar elementos",
[2] = "Seleccionar",
[3] = "¡Seleccione la combinación deseada!",
[4] = "Combinación en curso",
[5] = "Combinación exitosa",
[6] = "Combinación cancelada",
[7] = "Tasa de éxito: %.2f",
[8] = "Elementos necesarios para la combinación:",
[9] = "Tus artículos:",
[10] = "Resultado de la combinación:",
[11] = "Génesis de la máquina del caos",
[12] = "Mezclar elementos",
[13] = "¡Elementos faltantes para la combinación!",
[14] = "¡Este elemento no funciona en esta combinación!",
}

--[[
Configs Chaos Machine don't touch if you don't know!
--]]

local ChaosMachineSelectedItem = 0
local ChaosMachineSelectedItemClicked = 0
local ChaosMachineSelectedItemPosY = 0
local ChaosMachineSelectedItemClickedPosY = 0
local ChaosMachinePage = 0
local ChaosMachineScrollBarCurrentLine = 0
local ChaosMachineScrollBarMaxRenderLine = 13
local ChaosMachineScrollBarPosY = 0
local ChaosMachineScrollBarPosMouse = 0
local ChaosMachineScrollBarPosYMultiplier = 0
local ChaosMachineScrollBarHeight = 179
local ChaosMachineSelectedKey = 0
local ChaosMachineSelectedCombSelected = 0
local ChaosMachineItensIngredients = {}
local ChaosMachineCombinationStatus = 0
local ScrollBarPageOneMaxLine = 13
local ScrollBarPageCombMaxLine = 6
local ScrollBarPageMin = 0
local ScrollBarPageMax = 0

local m_Pos = { x = 260, y = 0 }

function ChaosMachineRenderFrame()
	CreateInterface(260, m_Pos.x, m_Pos.y, 190.0, 256.0, 0, 0, 0.7421875, 1.0, 1, 1, 0.0)
	CreateInterface(261, m_Pos.x, m_Pos.y + 256, 190.0, 177.0, 0, 0, 0.7421875, 0.69140625, 1, 1, 0.0)
	
	if ChaosMachinePage == 1 and ChaosMachineCombinationStatus == 0
	then
		if MousePosX() >= m_Pos.x + 73 and MousePosX() <= m_Pos.x + 73 + 44 and MousePosY() >= m_Pos.y + 380 and MousePosY() <= m_Pos.y + 380 + 32
		then
			SetFont(0)
			
			SetTextColor(255, 255, 255, 255)
			
			SetTextBackColor(0, 0, 0, 255)
			
			local MixText = CHAOS_MACHINE_TEXTS[GetLanguage()][1]
			
			RenderText3(m_Pos.x + 70, m_Pos.y + 370, MixText, 80, 3)
			
			if CheckClickClient() == 1
			then
				CreateInterface(293, m_Pos.x + 73, m_Pos.y + 380, 44.0, 32.0, 0, 0, 0.6875, 1.0, 1, 1, 0)
				
				CancelClick()
			else 
				CreateInterface(292, m_Pos.x + 73, m_Pos.y + 380, 44.0, 32.0, 0, 0, 0.6875, 1.0, 1, 1, 0)
			end
		else
			CreateInterface(292, m_Pos.x + 73, m_Pos.y + 380, 44.0, 32.0, 0, 0, 0.6875, 1.0, 1, 1, 0)
		end
	end
end

function RenderSelectButton(x, y, width, height)
	EnableAlphaTest()
	
	if MousePosX() >= x and MousePosX() <= x + width and MousePosY() >= y and MousePosY() <= y + height
	then
		glColor4f(0.60, 0.60, 0.60, 0.60)
		CreateInterface(1625, x, y, width, height, 0.0, 0.0, 0.875, 0.75, 1, 1, 0.0)
	else
		
		CreateInterface(1625, x, y, width, height, 0.0, 0.0, 0.875, 0.75, 1, 1, 0.0)
	end
	
	glColor4f(1.00, 1.00, 1.00, 1.00)
	
	SetFont(0)
	SetTextBackColor(0, 0, 0, 0)
	SetTextColor(216, 216, 216, 255)
	
	local Text = CHAOS_MACHINE_TEXTS[GetLanguage()][2]
	
	RenderText3(x + 17, y + 10, Text, width - #Text, 3)
	
	DisableAlphaBlend()
end

function RenderBox(x, y, width, height)
	EnableAlphaTest()
	
	glColor4f(0.0, 0.0, 0.0, 0.3)

	DrawBar(x, y, width, height, 0.0, 0)
	
	glColor4f(0.0, 0.0, 0.0, 0.5)

	DrawBar(x, y, width, height, 0.0, 0)
	
	if ChaosMachineSelectedItem ~= 0
	then
		glColor4f(0.2, 0.2, 0.2, 0.5)
		DrawBar(x, ChaosMachineSelectedItemPosY - 2, width, 10, 0.0, 0)
	end
	
	if ChaosMachineSelectedItemClicked ~= 0
	then
		glColor4f(0.2, 0.2, 0.2, 0.5)
		DrawBar(x, ChaosMachineSelectedItemClickedPosY - 2, width, 10, 0.0, 0)
	end
	
	glColor4f(0.5, 0.5, 0.5, 1.0)
	
	DrawBar(x, y, 1, height, 0.0, 0)
	
	DrawBar(x + width, y, 1, height, 0.0, 0)
	
	DrawBar(x, y, width, 1, 0.0, 0)
	
	DrawBar(x, y + height, width, 1, 0.0, 0)
	
	EndDrawBar()
	DisableAlphaBlend()
end

function RenderScrollBarPage(x, y, width, height, size)
	EnableAlphaTest()
	
	glColor4f(0.41, 0.38, 0.34, 1.0)

	DrawBar(x + width - 15, y + 10, 1, height - 20, 0.0, 0)
	
	DrawBar(x + width - 5, y + 10, 1, height - 20, 0.0, 0)
	
	DrawBar(x + width - 15, y + 10, 11, 1, 0.0, 0)
	
	DrawBar(x + width - 15, y + height - 10, 11, 1, 0.0, 0)
	
	EndDrawBar()
	DisableAlphaBlend()
	
	EnableAlphaTest()
	
	glColor4f(1.0, 1.0, 1.0, 1.0)
	
	CreateInterface(1609, x + width - 14, y + 11 + ChaosMachineScrollBarPosY, 9, ChaosMachineScrollBarHeight, 0.0, 0.03125, 0.6875, 0.03125, 1, 1, 0.0)

	CreateInterface(1609, x + width - 14, y + 11 + ChaosMachineScrollBarPosY, 9, 1.0, 0.0, 0.0, 0.6875, 0.03125, 1, 1, 0.0)

	CreateInterface(1609, x + width - 14, y + 11 + ChaosMachineScrollBarPosY + ChaosMachineScrollBarHeight - 1, 9, 1.0, 0.0, 0.0, 0.6875, 0.03125, 1, 1, 0.0)

	DisableAlphaBlend()
end

function RenderTextPageOne(x , y)
	EnableAlphaTest()

	SetFont(0)
	SetTextBackColor(0, 0, 0, 0)
	SetTextColor(215, 150, 230, 255)
	
	local posY = 0
	local line = 0

	for key = 1, #CHAOS_MACHINE_CONFIG_COMB_SELECTION do
		if line >= ChaosMachineScrollBarCurrentLine and line < ChaosMachineScrollBarMaxRenderLine
		then
			local combs = CHAOS_MACHINE_CONFIG_COMB_SELECTION[key]
		
			RenderText3(x + 10, y + posY, combs.CombinationName, 190, 3)
			
			posY = posY + 15
		end
		
		line = line + 1
	end
	
	DisableAlphaBlend()
end

function ChaosMachineRenderSelectPageOne()
	SetFont(0)
	
	SetTextBackColor(0, 0, 0, 0)
	
	SetTextColor(216, 216, 216, 255)
	
	RenderText3(m_Pos.x + 15, m_Pos.y + 70, CHAOS_MACHINE_TEXTS[GetLanguage()][3], 190, 3)
	
	RenderBox(m_Pos.x + 15, m_Pos.y + 100, 160, 200)
	
	RenderSelectButton(m_Pos.x + 57.5, m_Pos.y + 350, 80, 30)
	
	RenderScrollBarPage(m_Pos.x + 15, m_Pos.y + 100, 160, 200, 16)
	
	RenderTextPageOne(m_Pos.x + 20, m_Pos.y + 110)
end

function ChaosMachineRenderCombItensNeed(x, y)
	local posY = 0
	local line = 0

	for i in ipairs(ChaosMachineItensIngredients) do
		if line >= ChaosMachineScrollBarCurrentLine and line < ChaosMachineScrollBarMaxRenderLine
		then
			local itens = ChaosMachineItensIngredients[i].Ingredients
			local itensQuantity = getCountItensByIndexLevel(itens.ItemIndex, itens.Level)
			
			if itensQuantity == itens.Quantity
			then
				SetTextColor(000, 150, 000, 255)
			else
				SetTextColor(200, 000, 000, 255)
			end
			
			local strName = string.format('%s - [%d / %d]', itens.ItemName, itensQuantity, itens.Quantity)
			
			RenderText3(x + 15, y + posY, strName, 190, 3)
			
			posY = posY + 15
		end
		
		line = line + 1
	end
end

function ChaosMachineRenderCombinationPage()
	EnableAlphaTest()
	
	SetFont(0)
	SetTextBackColor(0, 0, 0, 0)
	SetTextColor(255, 255, 255, 255)
	
	RenderText3(m_Pos.x + 35, m_Pos.y + 45, string.format('%s', CHAOS_MACHINE_CONFIG_COMB_SELECTION[ChaosMachineSelectedKey].CombinationName), 190, 3)
	
	local TextComb = CHAOS_MACHINE_TEXTS[GetLanguage()][4]
	
	if ChaosMachineCombinationStatus == 1
	then
		SetTextColor(000, 150, 000, 255)
		TextComb = CHAOS_MACHINE_TEXTS[GetLanguage()][5]
	elseif ChaosMachineCombinationStatus == 2
	then
		SetTextColor(200, 000, 000, 255)
		TextComb = CHAOS_MACHINE_TEXTS[GetLanguage()][6]
	end
	
	RenderText3(m_Pos.x + 35, m_Pos.y + 60, TextComb, 190, 3)
	
	SetTextColor(255, 255, 255, 255)
	
	if (ChaosMachineCombinationStatus == 0)
	then
		SetTextColor(216, 216, 216, 255)
		
		RenderText3(m_Pos.x, m_Pos.y + 78, string.format(CHAOS_MACHINE_TEXTS[GetLanguage()][7], CHAOS_MACHINE_CONFIG_COMB_SELECTION[ChaosMachineSelectedKey].CombinationSuccessRate), 190, 3)
	
		RenderText3(m_Pos.x + 15, m_Pos.y + 95, CHAOS_MACHINE_TEXTS[GetLanguage()][8], 190, 1)
	end
	
	DisableAlphaBlend()
	
	local posYReduce = 0
	local MaxLines = 8
	local HeightBoxItem = 110
	
	--box itens comb
	if (ChaosMachineCombinationStatus == 0)
	then
		RenderBox(m_Pos.x + 15, m_Pos.y + 105, 160, 100)
		
		RenderScrollBarPage(m_Pos.x + 15, m_Pos.y + 100, 160, 110, 7)
		
		EnableAlphaTest()
		
		ChaosMachineRenderCombItensNeed(m_Pos.x + 18, m_Pos.y + 115)
		
		DisableAlphaBlend()
	else 
		posYReduce = 130
		MaxLines = 19
		HeightBoxItem = 220
	end
	
	EnableAlphaTest()
	
	SetTextColor(216, 216, 216, 255)
	
	if (ChaosMachineCombinationStatus == 0)
	then
		RenderText3(m_Pos.x, m_Pos.y + 225 - posYReduce, CHAOS_MACHINE_TEXTS[GetLanguage()][9], 190, 1)
	else
		RenderText3(m_Pos.x, m_Pos.y + 225 - posYReduce, CHAOS_MACHINE_TEXTS[GetLanguage()][10], 190, 1)
	end
	
	DisableAlphaBlend()
	
	--box my itens
	RenderBox(m_Pos.x + 15, m_Pos.y + 240 - posYReduce, 160, HeightBoxItem - 10)
	
	RenderItensChaosMachine(m_Pos.x + 20, m_Pos.y + 245 - posYReduce, HeightBoxItem, MaxLines)
end

function ChaosMachineRenderPages()
	SetFont(0)
	
	SetTextBackColor(0, 0, 0, 0)
	
	SetTextColor(216, 216, 216, 255)
	
	RenderText3(m_Pos.x + 35, m_Pos.y + 11, CHAOS_MACHINE_TEXTS[GetLanguage()][11], 190, 3)
	
	if ChaosMachinePage == 0
	then
		ChaosMachineRenderSelectPageOne()
	elseif ChaosMachinePage == 1
	then
		ChaosMachineRenderCombinationPage()
	end
end


function ChaosMachineRender()
	EnableAlphaTest()
	
	glColor4f(1.0, 1.0, 1.0, 1.0)
	
	ChaosMachineRenderFrame()
	
	ChaosMachineRenderPages()
	
	DisableAlphaBlend()
end

function ChaosMachineUpdate()
	
end

function ScrollingBar(value)
	if value > 0
	then
		if (ChaosMachineScrollBarMaxRenderLine < ScrollBarPageMin)
		then
			ChaosMachineScrollBarMaxRenderLine = ChaosMachineScrollBarMaxRenderLine + 1
			ChaosMachineScrollBarCurrentLine = ChaosMachineScrollBarCurrentLine + 1
			ChaosMachineScrollBarPosY = ChaosMachineScrollBarPosY + ChaosMachineScrollBarPosYMultiplier
		end
	elseif value < 0
	then
		if (ChaosMachineScrollBarMaxRenderLine > ScrollBarPageMax)
		then
			ChaosMachineScrollBarMaxRenderLine = ChaosMachineScrollBarMaxRenderLine - 1
			ChaosMachineScrollBarCurrentLine = ChaosMachineScrollBarCurrentLine - 1
			ChaosMachineScrollBarPosY = ChaosMachineScrollBarPosY - ChaosMachineScrollBarPosYMultiplier
		end
	end
end

function ChaosMachineScrollBarPageOneMouseCheckMouseClicked()
	if GetKeyboardPress(Keys.LButton) == 1
	then
		if MousePosX() >= m_Pos.x + 150 and MousePosX() <= m_Pos.x + 190
		then
			local value = MousePosY() - ChaosMachineScrollBarPosMouse
			
			if value < 0
			then
				if (MousePosY() <= (m_Pos.y + 100 + ChaosMachineScrollBarPosY) + 15)
				then
					ScrollingBar(-1)
				end
			elseif value > 0
			then
				if (MousePosY() >= (m_Pos.y + 100 + ChaosMachineScrollBarPosY) + 15)
				then
					ScrollingBar(1)
				end
			end
			
			ChaosMachineScrollBarPosMouse = MousePosY()
		end
	end
end

function ChaosMachineScrollBarPageCombMouseCheckMouseClicked()
	if GetKeyboardPress(Keys.LButton) == 1
	then
		if MousePosX() >= m_Pos.x + 150 and MousePosX() <= m_Pos.x + 190 
			and MousePosY() >= m_Pos.y + 50 and MousePosY() <= m_Pos.y + 210
		then
			local value = MousePosY() - ChaosMachineScrollBarPosMouse
			
			if value < 0
			then
				if (MousePosY() <= (m_Pos.y + 100 + ChaosMachineScrollBarPosY) + 15)
				then
					ScrollingBar(-1)
				end
			elseif value > 0
			then
				if (MousePosY() >= (m_Pos.y + 100 + ChaosMachineScrollBarPosY) + 15)
				then
					ScrollingBar(1)
				end
			end
			
			ChaosMachineScrollBarPosMouse = MousePosY()
		end
	end
end

function ChaosMachineScrollBarPageOneMouse()
	ChaosMachineSelectedItem = 0
	local x = m_Pos.x + 20
	local y = m_Pos.y + 110
	local posY = 0
	local line = 0

	for key = 1, #CHAOS_MACHINE_CONFIG_COMB_SELECTION do
		if line >= ChaosMachineScrollBarCurrentLine and line < ChaosMachineScrollBarMaxRenderLine
		then
			if MousePosX() >= x and MousePosX() <= x + 130
			then
				if MousePosY() >= (y + posY) and MousePosY() <= (y + posY) + 10
				then
					if CheckClickClient() == 1
					then
						ChaosMachineSelectedCombSelected = CHAOS_MACHINE_CONFIG_COMB_SELECTION[key].Combination
						ChaosMachineSelectedKey = key
						ChaosMachineSelectedItemClicked = 1
						ChaosMachineSelectedItemClickedPosY = (y + posY)
						CancelClick()
					end
					
					ChaosMachineSelectedItem = 1
					ChaosMachineSelectedItemPosY = (y + posY)
				end
			end
			
			posY = posY + 15
		end
		
		line = line + 1
	end
end

function ChaosMachineSetIngredientItens()
	if ChaosMachineSelectedCombSelected == 0
	then
		return
	end
	
	if CHAOS_MACHINE_CONFIG_COMB_SELECTION[ChaosMachineSelectedKey] == nil
	then
		ChaosMachineSelectedKey = 1
		return
	end
	
	if CHAOS_MACHINE_CONFIG_COMB_INGREDIENTS[ChaosMachineSelectedCombSelected] == nil
	then
		return
	end
	
	local value = 1
	
	for i in ipairs(CHAOS_MACHINE_CONFIG_COMB_INGREDIENTS[ChaosMachineSelectedCombSelected]) do
		ChaosMachineItensIngredients[value] = { Ingredients = CHAOS_MACHINE_CONFIG_COMB_INGREDIENTS[ChaosMachineSelectedCombSelected][i] }
		
		value = value + 1
	end
end

function ChaosMachineSelectNextPage()
	ChaosMachinePage = 1
	
	ChaosMachineItensIngredients = nil
	ChaosMachineItensIngredients = {}
	
	ChaosMachineSetIngredientItens()
	
	ChaosMachineCombinationStatus = getChaosBoxGenesisState()
	ChaosMachineSelectedItem = 0
	ChaosMachineSelectedItemClicked = 0
	ChaosMachineSelectedItemClickedPosY = 0
	ChaosMachineSelectedItemPosY = 0
	ChaosMachineScrollBarCurrentLine = 0
	ChaosMachineScrollBarMaxRenderLine = ScrollBarPageCombMaxLine
	ScrollBarPageMax = ScrollBarPageCombMaxLine
	ChaosMachineScrollBarPosY = 0
	ChaosMachineScrollBarPosMouse = 0
	ScrollBarPageMin = #ChaosMachineItensIngredients
	
	ChaosMachineScrollBarHeight = 88 - ((ScrollBarPageMin-ScrollBarPageMax)*7)
	
	if ScrollBarPageMin > ScrollBarPageMax
	then
		local BarSize = 88 - ChaosMachineScrollBarHeight
		ChaosMachineScrollBarPosYMultiplier = BarSize/(#ChaosMachineItensIngredients-ScrollBarPageMax)
	else
		ChaosMachineScrollBarHeight = 88
	end
	
	if ChaosMachineScrollBarHeight < 20
	then
		ChaosMachineScrollBarHeight = 20
	end
end

function ChaosMachineCheckClickSelectPageOne()
	if CheckClickClient() == 1
	then
		if MousePosX() >= m_Pos.x + 57.5 and MousePosX() <= m_Pos.x + 57.5 + 75 and MousePosY() >= m_Pos.y + 350 and MousePosY() <= m_Pos.y + 350 + 30
		then
			if ChaosMachineSelectedKey ~= 0
			then
				SetChaosBoxGenesis(ChaosMachineSelectedKey, ChaosMachineSelectedCombSelected)
				ChaosMachineSelectNextPage()
			end
			
			CancelClick()
		end
	end
end

function ChaosMachineButtomMix()
	if ChaosMachineCombinationStatus ~= 0
	then
		return
	end

	if MousePosX() >= m_Pos.x + 73 and MousePosX() <= m_Pos.x + 73 + 44 and MousePosY() >= m_Pos.y + 380 and MousePosY() <= m_Pos.y + 380 + 32 and CheckClickClient() == 1
	then
		EnableAlphaTest()
	
		SetTextColor(216, 216, 216, 255)
		
		SetTextBackColor(0, 0, 0, 255)
		
		RenderText3(m_Pos.x + 70, m_Pos.y + 370, CHAOS_MACHINE_TEXTS[GetLanguage()][12], 40, 3)
		
		DisableAlphaBlend()
	end
end

function ChaosMachineUpdateMousePageOne()
	if ChaosMachinePage == 0
	then
		ChaosMachineScrollBarPageOneMouse()
		ChaosMachineScrollBarPageOneMouseCheckMouseClicked()
		ChaosMachineCheckClickSelectPageOne()
	end
end

function ChaosMachineUpdateMousePageComb()
	ChaosMachineButtomMix()
	ChaosMachineScrollBarPageCombMouseCheckMouseClicked()
	
	if MousePosX() >= m_Pos.x + 73 and MousePosX() <= m_Pos.x + 73 + 44 and MousePosY() >= m_Pos.y + 380 and MousePosY() <= m_Pos.y + 380 + 32
	then
		if CheckClickClient() == 1
		then
			if ChaosMachineCheckCanMix() == 0
			then
				SendMessageClient(CHAOS_MACHINE_TEXTS[GetLanguage()][13])
			else
				SendChaosMachineMix()
			end
			
			CancelClick()
		end
	end
end

function ChaosMachineUpdateMouse()
	if ChaosMachinePage == 0
	then
		ChaosMachineUpdateMousePageOne()
	elseif ChaosMachinePage == 1
	then
		ChaosMachineUpdateMousePageComb()
	end
	
	if MousePosX() >= m_Pos.x and MousePosX() <= m_Pos.x + 190
	then
		if MousePosY() >= m_Pos.y + 0 and MousePosY() <= m_Pos.y + 450
		then
			CancelClick()
		end
	end
end

function ChaosMachineScrollingPageOne(value)
	if MousePosX() >= m_Pos.x and MousePosX() <= m_Pos.x + 190
	then
		if MousePosY() >= m_Pos.y + 50 and MousePosY() <= m_Pos.y + 380
		then
			if value > 0
			then
				ScrollingBar(-1)
			end
			
			if value < 0
			then
				ScrollingBar(1)
			end
		end
	end
end

function ChaosMachineScrollingPageComb(value)
	if MousePosX() >= m_Pos.x and MousePosX() <= m_Pos.x + 190
	then
		if MousePosY() >= m_Pos.y + 100 and MousePosY() <= m_Pos.y + 210
		then
			if value > 0
			then
				ScrollingBar(-1)
			end
			
			if value < 0
			then
				ScrollingBar(1)
			end
		end
	end
end

function ChaosMachineScrolling(value)
	if ChaosMachinePage == 0
	then
		ChaosMachineScrollingPageOne(value)
	elseif ChaosMachinePage == 1
	then
		ChaosMachineScrollingPageComb(value)
	end
end

function ChaosMachineMixResult(result)
	ChaosMachineCombinationStatus = result
end

function ChaosMachineCheckItens(ItemIndex, Quantity, Level)
	local itemFind = 0
	local itemQuantity = 0
	
	local maxitens = getMaxItens() - 1

	for i = 0, maxitens do
		local item = ChaosMachine.new(i)
		
		if item ~= nil
		then
			if ItemIndex == item:getIndex() and (Level == -1 or item:getLevel() == Level)
			then
				itemFind = 1
				itemQuantity = itemQuantity + 1
			end
		end
		
		item = nil
	end
	
	--clear stack from client
	collectgarbage()
	
	if itemFind == 1 and itemQuantity == Quantity
	then
		return 1
	end
	
	return 0
end

function ChaosMachineCheckCanMix()
	local itemMissing = 0
	
	for i in ipairs(ChaosMachineItensIngredients) do
		local itens = ChaosMachineItensIngredients[i].Ingredients
		
		if itens ~= nil
		then
			if ChaosMachineCheckItens(itens.ItemIndex, itens.Quantity, itens.Level) == 0
			then
				itemMissing = itemMissing + 1
			end
		end
	end
	
	if itemMissing == 0
	then
		return 1
	end
	
	return 0
end

function ChaosMachineCheckCanMoveItem(ItemIndex)
	if ChaosMachineCombinationStatus ~= 0
	then
		return 0
	end

	local itemFind = 0

	for i in ipairs(ChaosMachineItensIngredients) do
		local itens = ChaosMachineItensIngredients[i].Ingredients
		
		if itens ~= nil
		then
			if itens.ItemIndex == ItemIndex
			then
				itemFind = 1
				break
			end
		end
	end
	
	if itemFind == 1
	then
		return 1
	else
		SendMessageClient(CHAOS_MACHINE_TEXTS[GetLanguage()][14])
	end
	
	return 1
end

function ChaosMachineOpenning()
	if getChaosBoxGenesisSelectedKey() > 0
	then
		ChaosMachineSelectedCombSelected = getChaosBoxGenesisSelectedComb()
		ChaosMachineSelectedKey = getChaosBoxGenesisSelectedKey()
		ChaosMachineSelectNextPage()
		return
	end

	ChaosMachineCombinationStatus = 0
	ChaosMachinePage = 0
	ChaosMachineSelectedItem = 0
	ChaosMachineSelectedItemClicked = 0
	ChaosMachineSelectedItemClickedPosY = 0
	ChaosMachineSelectedItemPosY = 0
	ChaosMachineSelectedKey = 0
	ChaosMachineSelectedCombSelected = 0
	ChaosMachineScrollBarCurrentLine = 0
	ChaosMachineScrollBarMaxRenderLine = ScrollBarPageOneMaxLine
	ScrollBarPageMax = ScrollBarPageOneMaxLine
	ChaosMachineScrollBarPosY = 0
	ChaosMachineScrollBarPosMouse = 0
	ScrollBarPageMin = #CHAOS_MACHINE_CONFIG_COMB_SELECTION
	ChaosMachineScrollBarHeight = 179 - ((ScrollBarPageMin-ScrollBarPageMax)*10)
	
	if ScrollBarPageMin > ScrollBarPageMax
	then
		local BarSize = 179 - ChaosMachineScrollBarHeight
		ChaosMachineScrollBarPosYMultiplier = BarSize/(#CHAOS_MACHINE_CONFIG_COMB_SELECTION-ScrollBarPageMax)
	else
		ChaosMachineScrollBarHeight = 179
		ChaosMachineScrollBarPosYMultiplier = 0
	end
	
	if ChaosMachineScrollBarHeight < 20
	then
		ChaosMachineScrollBarHeight = 20
	end
	
	ChaosMachineItensIngredients = nil
	ChaosMachineItensIngredients = {}
	
	m_Pos.x = 260
	m_Pos.y = 0
end