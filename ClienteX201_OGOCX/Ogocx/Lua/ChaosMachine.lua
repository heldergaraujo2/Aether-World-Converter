-----------------------------------------
	-- Script:		Chaos Machine
	-- Criador:		Pedro Borges
-----------------------------------------

-- Index da combinação
-- Nome da combinação
-- Taxa de sucesso (0.01 a 100)
-- Grupo no item.txt do item que identifica a combinação
-- Id no item.txt do item que identifica a combinação
ChaosMachine_Config = {
{Index = 1, Nome = "Fenrir Ghost Gold", Sucesso = 100, Grupo = 13, Id = 37},
{Index = 2, Nome = "Horse Ghost Gold", Sucesso = 0.01, Grupo = 13, Id = 4},
}


-- Index da combinação
-- Nome da combinação
-- Quantidade do item
-- Grupo no item.txt 
-- Id no item.txt
ChaosMachine_Itens = {
{Index = 1, Nome = "Horn of Fenrir", Quantidade = 1, Grupo = 13, Id = 37},
{Index = 1, Nome = "Jewel of Creation", Quantidade = 2, Grupo = 14, Id = 22},
{Index = 1, Nome = "Jewel of Bless", Quantidade = 2, Grupo = 14, Id = 13},
{Index = 1, Nome = "Jewel of Soul", Quantidade = 2, Grupo = 14, Id = 14},

{Index = 2, Nome = "Dark Horse", Quantidade = 1, Grupo = 13, Id = 4},
{Index = 2, Nome = "Jewel of Creation", Quantidade = 2, Grupo = 14, Id = 22},
{Index = 2, Nome = "Jewel of Bless", Quantidade = 2, Grupo = 14, Id = 13},
{Index = 2, Nome = "Jewel of Soul", Quantidade = 2, Grupo = 14, Id = 14},
}

function GET_ITEM(x, y)
	return x * 512 + y
end

function CheckValidItem(index)
	if index == 65535 or index == -1
	then
		return 0
	end
	
	return 1
end

function ChaosMachineCheckCombination()
	local combination = nil
	for slot = 0, 31 do
		local index = ChaosBoxGetIndex(slot)
		
		if CheckValidItem(index) == 1
		then
			if combination == nil then
				for i in ipairs(ChaosMachine_Config) do
					if index == GET_ITEM(ChaosMachine_Config[i].Grupo, ChaosMachine_Config[i].Id) then
						combination = ChaosMachine_Config[i]
					end
				end
			end
		end
	end
	
	if combination ~= nil then
		SetCombinationIdenty(combination.Index)
		SetCombinationName(string.format("%s", combination.Nome))
		return 1
	end
	
	return 0
end

function ChaosMachineWindow()
	local combination = GetCombinationIdenty()
	if combination ~= 0 then
		for i in ipairs(ChaosMachine_Config) do
			if combination == ChaosMachine_Config[i].Index then
				combination = ChaosMachine_Config[i]
			end
		end
	
		local itens = {}
		for i in ipairs(ChaosMachine_Itens) do
			if ChaosMachine_Itens[i].Index == combination.Index then
				local index = GET_ITEM(ChaosMachine_Itens[i].Grupo, ChaosMachine_Itens[i].Id)
				table.insert(itens, index)
				itens[index] = {Nome = ChaosMachine_Itens[i].Nome, QuantidadeReq = ChaosMachine_Itens[i].Quantidade, QuantidadeTem = 0}
			end
		end
		
		for slot = 0, 31 do
			local index = ChaosBoxGetIndex(slot)
			if itens[index] ~= nil then
				itens[index].QuantidadeTem = itens[index].QuantidadeTem + 1
			end
		end
		
		SetTextBackColor(0, 0, 0, 0)
		SetTextColor(225, 225, 225, 225)
		SetText(20, 75, string.format("Chance de sucesso: %g", combination.Sucesso).."%")
		
		
		SetTextBackColor(0, 0, 0, 0)
		SetTextColor(255, 255, 0, 255)
		SetText(20, 55, string.format("%s", combination.Nome))
		
		local initpos = 200
		for i, index in ipairs(itens) do
			if itens[index].QuantidadeTem < itens[index].QuantidadeReq or itens[index].QuantidadeTem > itens[index].QuantidadeReq then
				SetTextBackColor(0, 0, 0, 0)
				SetTextColor(255, 0, 0, 255)	
			else
				SetTextBackColor(0, 0, 0, 0)
				SetTextColor(0, 255, 0, 255)
			end		
			SetText(20, initpos, string.format("%s %d / %d", itens[index].Nome, itens[index].QuantidadeTem, itens[index].QuantidadeReq))
			initpos = initpos + 10
		end
	end
end