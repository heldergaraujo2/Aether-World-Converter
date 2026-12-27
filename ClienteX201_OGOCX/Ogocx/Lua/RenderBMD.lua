--[[
here you can create effect bmd like custombmd
]]--

local WingGhostNumber = 0

function GET_MODEL_INDEX(x, y)
	return (x * 512) + (y + 582)
end

function RenderModel(BMDStruct, ObjStruct, ModelIndex, Alpha, Red)
	
	if GET_MODEL_INDEX(12, 50) == ModelIndex -- Wing de MG aquela "roxa"
	then
		ModelBeginRender()
		
		local ObjectAlpha = GetObjectAlpha(ObjStruct)
		local ObjectMeshLight = GetObjectMeshLight(ObjStruct)
		local ObjectTextCoordU = GetObjectTextCoordU(ObjStruct)
		local ObjectTextCoordV = GetObjectTextCoordV(ObjStruct)
		
		local TextCoord = GetRandTime(0.25)
		
		CreateBMDLayers(BMDStruct, 0, 2, ObjectAlpha, 0, ObjectMeshLight, TextCoord, TextCoord, -1)
		
		ModelSetColorR(BMDStruct, 0.80)
		ModelSetColorG(BMDStruct, 0.80)
		ModelSetColorB(BMDStruct, 0.80)
		
		CreateBMDLayers(BMDStruct, 1, 2, ObjectAlpha, 2, ObjectMeshLight, ObjectTextCoordU, ObjectTextCoordV, -1)
		
		CreateBMDLayers(BMDStruct, 2, 2, ObjectAlpha, 1, ObjectMeshLight, ObjectTextCoordU, ObjectTextCoordV, -1)
		
		CreateBMDLayers(BMDStruct, 3, 2, ObjectAlpha, 1, ObjectMeshLight, ObjectTextCoordU, ObjectTextCoordV, -1)
		
		CreateBMDLayers(BMDStruct, 4, 66, ObjectAlpha, 1, GetRandFloat(-3.0, 0.0) * 0.9 + 0.10, ObjectTextCoordU, ObjectTextCoordV, -1)
		
		ModelEndRender()
		return 1
	end
	
	if GET_MODEL_INDEX(12, 51) == ModelIndex -- Wing Conqueror
	then
		ModelClearGL(BMDStruct)
		
		local ObjectAlpha = GetObjectAlpha(ObjStruct)
		local ObjectMeshLight = GetObjectMeshLight(ObjStruct)
		local ObjectTextCoordU = GetObjectTextCoordU(ObjStruct)
		local ObjectTextCoordV = GetObjectTextCoordV(ObjStruct)

		CreateBMDLayers(BMDStruct,1,66,ObjectAlpha,1,ObjectMeshLight,ObjectTextCoordU,ObjectTextCoordV,-1)
		
		local MeshLight = GetRandFloat(-2.0, 0.30);

		if MeshLight < 0.400
		then
			MeshLight = 0.400
		end

		CreateBMDLayers(BMDStruct,0,2,ObjectAlpha,1,ObjectMeshLight,ObjectTextCoordU,ObjectTextCoordV,-1)
		CreateBMDLayers(BMDStruct,0,66,ObjectAlpha,0,MeshLight,ObjectTextCoordU,ObjectTextCoordV,10002)
		return 1
	end
	
	if GET_MODEL_INDEX(12, 52) == ModelIndex  -- Wing Ghost
	then
		local ObjectAlpha = GetObjectAlpha(ObjStruct)
		local ObjectMesh = GetObjectMesh(ObjStruct)
		local ObjectMeshLight = GetObjectMeshLight(ObjStruct)
		local ObjectTextCoordU = GetObjectTextCoordU(ObjStruct)
		local ObjectTextCoordV = GetObjectTextCoordV(ObjStruct)
	
		if (ModelGetColorR(BMDStruct) ~= 1.0
			or ModelGetColorG(BMDStruct) ~= 1.0
			or ModelGetColorB(BMDStruct) ~= 1.0)
		then
			ModelClearGL(BMDStruct)
		
			CreateBMDLayers(BMDStruct, 0, 2, ObjectAlpha, 1, ObjectMeshLight, ObjectTextCoordU, ObjectTextCoordV, -1)
			
			local color = GetRandFloat(-6.0, 0.0) + 0.30;
			
			if color > 1.0
			then
				color = 1.0
			end
			
			ModelSetColorR(BMDStruct, color)
			ModelSetColorG(BMDStruct, color)
			ModelSetColorB(BMDStruct, color)
			
			CreateBMDLayers(BMDStruct, 0, 66, ObjectAlpha, ObjectMesh, ObjectMeshLight, ObjectTextCoordU, ObjectTextCoordV, 10016)
			
			ModelSetColorR(BMDStruct, 1.0)
			ModelSetColorG(BMDStruct, 0.80)
			ModelSetColorB(BMDStruct, 0.65)
			
			CreateBMDLayers(BMDStruct, 0, 68, ObjectAlpha, ObjectMesh, ObjectMeshLight, ObjectTextCoordU, ObjectTextCoordV, 10017)
			
			ModelSetColorR(BMDStruct, 1.0)
			ModelSetColorG(BMDStruct, 1.0)
			ModelSetColorB(BMDStruct, 1.0)
			
			CreateBMDLayers(BMDStruct, 1, 2, ObjectAlpha, ObjectMesh, ObjectMeshLight, ObjectTextCoordU, ObjectTextCoordV, -1)
			
			ModelSetColorR(BMDStruct, 0.40)
			ModelSetColorG(BMDStruct, 0.45)
			ModelSetColorB(BMDStruct, 1.00)
			
			CreateBMDLayers(BMDStruct, 2, 66, ObjectAlpha, ObjectMesh, ObjectMeshLight, ObjectTextCoordU, ObjectTextCoordV, -1)
			
			ModelSetColorR(BMDStruct, 0.40)
			ModelSetColorG(BMDStruct, 0.76)
			ModelSetColorB(BMDStruct, 0.95)
			
			local CoordU = GetRandTimeU(15, 40, 0.25)
			local CoordV = GetRandTimeV(15, 40, 0.25)
			
			CreateBMDLayers(BMDStruct, 3, 66, ObjectAlpha, 3, ObjectMeshLight, CoordU, CoordV, -1)
			
			ModelSetColorR(BMDStruct, 0.25)
			ModelSetColorG(BMDStruct, 0.35)
			ModelSetColorB(BMDStruct, 1.0)
			
			local GhostWingEffect = math.floor(WingGhostNumber)
			
			CreateBMDLayers(BMDStruct, 4, 66, ObjectAlpha, ObjectMesh, ObjectMeshLight, ObjectTextCoordU, ObjectTextCoordV, 10003 + GhostWingEffect)
			
			WingGhostNumber = WingGhostNumber + 0.75
			
			if WingGhostNumber > 12.0
			then
				WingGhostNumber = 0.0;
			end
		else
			ModelBeginRender()
			
			CreateBMDLayers(BMDStruct, 0, 2, ObjectAlpha, 1, ObjectMeshLight, ObjectTextCoordU, ObjectTextCoordV, -1)
			
			local color = GetRandFloat(-6.0, 0.0) + 0.30;
			
			if color > 1.0
			then
				color = 1.0
			end
			
			ModelSetColorR(BMDStruct, color)
			ModelSetColorG(BMDStruct, color)
			ModelSetColorB(BMDStruct, color)
			
			CreateBMDLayers(BMDStruct, 0, 66, ObjectAlpha, ObjectMesh, ObjectMeshLight, ObjectTextCoordU, ObjectTextCoordV, 10016)
			
			ModelSetColorR(BMDStruct, 1.0)
			ModelSetColorG(BMDStruct, 0.80)
			ModelSetColorB(BMDStruct, 0.65)
			
			CreateBMDLayers(BMDStruct, 0, 68, ObjectAlpha, ObjectMesh, ObjectMeshLight, ObjectTextCoordU, ObjectTextCoordV, 10017)
			
			ModelSetColorR(BMDStruct, 1.0)
			ModelSetColorG(BMDStruct, 1.0)
			ModelSetColorB(BMDStruct, 1.0)
			
			CreateBMDLayers(BMDStruct, 1, 2, ObjectAlpha, ObjectMesh, ObjectMeshLight, ObjectTextCoordU, ObjectTextCoordV, -1)
			
			ModelSetColorR(BMDStruct, 0.40)
			ModelSetColorG(BMDStruct, 0.45)
			ModelSetColorB(BMDStruct, 1.00)
			
			CreateBMDLayers(BMDStruct, 2, 66, ObjectAlpha, ObjectMesh, ObjectMeshLight, ObjectTextCoordU, ObjectTextCoordV, -1)
			
			ModelSetColorR(BMDStruct, 0.40)
			ModelSetColorG(BMDStruct, 0.76)
			ModelSetColorB(BMDStruct, 0.95)
			
			local CoordU = GetRandTimeU(15, 40, 0.25)
			local CoordV = GetRandTimeV(15, 40, 0.25)
			
			CreateBMDLayers(BMDStruct, 3, 66, ObjectAlpha, 3, ObjectMeshLight, CoordU, CoordV, -1)
			
			ModelSetColorR(BMDStruct, 0.25)
			ModelSetColorG(BMDStruct, 0.35)
			ModelSetColorB(BMDStruct, 1.0)
			
			local GhostWingEffect = math.floor(WingGhostNumber)
			
			CreateBMDLayers(BMDStruct, 4, 66, ObjectAlpha, ObjectMesh, ObjectMeshLight, ObjectTextCoordU, ObjectTextCoordV, 10003 + GhostWingEffect)
			
			WingGhostNumber = WingGhostNumber + 0.75
			
			if WingGhostNumber > 12.0
			then
				WingGhostNumber = 0.0;
			end
			
			ModelSetColorR(BMDStruct, 1.00)
			ModelSetColorG(BMDStruct, 1.00)
			ModelSetColorB(BMDStruct, 1.00)
			
			ModelClearGL(BMDStruct)
			
			CreateBMDLayers(BMDStruct, 5, 2, ObjectAlpha, 1, ObjectMeshLight, ObjectTextCoordU, ObjectTextCoordV, -1)
			
			ModelEndRender()
		end
		
		return 1
	end

	return 0
end

--[[
here is when item have glow
--]]
function RenderModel2(BMDStruct, ObjStruct, ModelIndex, Alpha, Red)
	if GET_MODEL_INDEX(12, 50) == ModelIndex
	then
		return 1
	end
	
	if GET_MODEL_INDEX(12, 51) == ModelIndex
	then
		return 1
	end
	
	return 0
end

--[[
here is when item have glow
--]]
function RenderModel3(BMDStruct, ObjStruct, ModelIndex, Alpha, Red)
	if GET_MODEL_INDEX(12, 50) == ModelIndex
	then
		return 1
	end
	
	if GET_MODEL_INDEX(12, 51) == ModelIndex
	then
		return 1
	end
	
	return 0
end