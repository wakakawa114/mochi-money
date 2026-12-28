// 簡體先逐字換回繁體再認，所以這裡的詞用繁體寫
LEX = { norm: s => s.replace(/[\u4e00-\u9fff]/g, c => S2T[c] || c),
  items: { lunch: '外賣|快餐|盒飯|飯店', metro: '地鐵', bus: '公交', taxi: '打車|滴滴|出租車|網約車', rail: '動車', night: '夜宵', bike: '共享單車|哈囉|摩拜', carfix: '補胎', fee: '服務費', baby: '尿不濕|月嫂|幼兒園|保姆', bag: '手表|腕表|首飾盒', tool: '裝修', appliance: '空調|電飯煲|熱水器', parcel: '淘寶|京東|拼多多', ship: '順豐|菜鳥驛站', gadget: '數碼', phone: '話費', net: '寬帶|網絡', stove: '燃氣', hair: '理髮', snack: '零食', salary: '工資', commission: '提成', reimburse: '報銷', side: '外快|接單', pocket: '零花' } };
