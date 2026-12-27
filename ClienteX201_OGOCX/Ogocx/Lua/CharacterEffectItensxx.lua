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

	if (ItemIndex == GET_ITEM_MODEL(12, 60))
	then
		
--[[
			CreateSprite(BMDStruct, 1452, 47, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 24, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 31, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 40, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 8, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 17, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 46, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 23, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 35, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 39, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 44, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 45, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 12, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 16, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 21, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 22, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 61, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 60, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 59, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 62, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 55, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 52, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 53, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 54, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 4, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 42, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 27, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 21, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 53, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 59, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 5, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 28, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 10, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
			CreateSprite(BMDStruct, 1452, 39, 0.8, 0.94, 0.53, 0.12, ObjectStruct)
		]]
		
	end
end
