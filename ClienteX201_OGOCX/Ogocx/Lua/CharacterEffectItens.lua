--[[
CreateSprite(
BMDStruct
EffectIndex
Bone (Skeleton)
Size
R
G
B
ObjectStruct
)

CreateParticle(
BMDStruct
EffectIndex
EffectValue
Bone (Skeleton)
Size
R
G
B
ObjectStruct
)

Recomendado não utilizar mais de 50 efeitos por itens!
Recommended not to use more than 50 effects per item!
¡Se recomienda no usar más de 50 efectos por elemento!
]]

function GET_ITEM_MODEL(x, y)
	return ((x * 512) + y + 582)
end

function CharacterItensEffect(ObjectStruct, BMDStruct, ItemIndex)
	local light = { 0, 0, 0 }

	--[[if (ItemIndex == GET_ITEM_MODEL(12, 50))
	then
		for i = 0, 60 do
			light[0] = math.random(15, 225)
			light[1] = math.random(15, 225)
			light[2] = math.random(15, 225)
			
			CreateSprite(BMDStruct, 1452, i, 2.0, light[0]/255, light[1]/255, light[2]/255, ObjectStruct)
			
			CreateParticle(BMDStruct, 1783, 3, i, 1.0, light[2]/255, light[0]/255, light[1]/255, ObjectStruct)
		end
	end--]]
end
