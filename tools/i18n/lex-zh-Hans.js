// 簡體先逐字換回繁體再認，所以這裡的詞用繁體寫
LEX = { norm: s => s.replace(/[\u4e00-\u9fff]/g, c => S2T[c] || c),
  items: { lunch: '外賣|快餐|盒飯', dinner: '夜宵', metro: '地鐵', bus: '公交', taxi: '打車|滴滴|出租車|網約車', rail: '動車', parcel: '淘寶|京東|拼多多', ship: '順豐|菜鳥驛站', gadget: '數碼', phone: '話費', net: '寬帶', stove: '燃氣', hair: '理髮', snack: '零食', salary: '工資', commission: '提成', reimburse: '報銷', side: '外快|接單', pocket: '零花' } };
