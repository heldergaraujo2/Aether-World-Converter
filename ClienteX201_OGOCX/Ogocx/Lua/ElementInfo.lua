function GET_ITEM(x, y)
	return (x * 512 + y) + 582
end

function ElementSlotSetInformation()
	SetElementInformation(GET_ITEM(13, 400), 1, 0.0, 0.90) -- Index + Array, Movement Type, Height On Floor, Size Element
	
	SetElementEffect(GET_ITEM(13, 400), 1, 1778, 14, 0, 1.0, 1.0, 0.20, 0.10, 0.0, 0.0, 0.0, 0, 100)
end