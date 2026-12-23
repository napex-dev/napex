List<String> out = new List<String>();
Json_GetOnly src = new Json_GetOnly();
src.parentId = 'p1';
src.name = 'n';
String payload = JSON.serialize(src);
out.add('serialized ' + payload);
Json_GetOnly back = (Json_GetOnly) JSON.deserialize(payload, Json_GetOnly.class);
out.add('roundtrip isChild ' + back.isChild + ' parentId ' + back.parentId + ' name ' + back.name + ' label ' + back.label + ' count ' + back.count);
try {
    Json_GetOnly x = (Json_GetOnly) JSON.deserialize('{"parentId":null,"isChild":true}', Json_GetOnly.class);
    out.add('get-only true over null parent ' + x.isChild);
} catch (Exception e) {
    out.add('get-only ' + e.getTypeName() + ' ' + e.getMessage());
}
try {
    Json_GetOnly x = (Json_GetOnly) JSON.deserialize('{"label":"L","count":5}', Json_GetOnly.class);
    out.add('private set label ' + x.label + ' count ' + x.count);
} catch (Exception e) {
    out.add('private set ' + e.getTypeName() + ' ' + e.getMessage());
}
try {
    Json_GetOnly x = (Json_GetOnly) JSON.deserializeStrict('{"isChild":false}', Json_GetOnly.class);
    out.add('strict get-only ' + x.isChild);
} catch (Exception e) {
    out.add('strict get-only ' + e.getTypeName() + ' ' + e.getMessage());
}
for (String s : out) System.debug(s);
