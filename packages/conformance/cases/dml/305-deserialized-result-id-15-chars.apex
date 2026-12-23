// A 15-character Id in the JSON of a Database result is held as the 18-character Id; a String Id fits an overload with an Id parameter.
String withId(Id x) { return 'id ' + (x != null); }
String withId(List<Object> x) { return 'list'; }
String short15 = '001000000000001';
Database.SaveResult s = (Database.SaveResult) JSON.deserialize('{"success": true, "id": "' + short15 + '"}', Database.SaveResult.class);
System.debug(s.getId());
System.debug(String.valueOf(s.getId()).length());
Database.UpsertResult u = (Database.UpsertResult) JSON.deserialize('{"success": true, "created": true, "id": "' + short15 + '"}', Database.UpsertResult.class);
System.debug(u.getId());
Database.DeleteResult d = (Database.DeleteResult) JSON.deserialize('{"success": true, "id": "' + short15 + '"}', Database.DeleteResult.class);
System.debug(d.getId());
Database.LeadConvertResult lc = (Database.LeadConvertResult) JSON.deserialize('{"success": true, "leadid": "00Q000000000001"}', Database.LeadConvertResult.class);
System.debug(lc.getLeadId());
Database.MergeResult m = (Database.MergeResult) JSON.deserialize('{"success": true, "id": "' + short15 + '"}', Database.MergeResult.class);
System.debug(m.getId());
// The same value passed on to a parameter of type Id.
System.debug(withId(s.getId()));
// An 18-character Id whose suffix is not the canonical one (as a mock Id of key prefix, zeros and a counter).
Database.SaveResult odd = (Database.SaveResult) JSON.deserialize('{"success": true, "id": "001000000000000001"}', Database.SaveResult.class);
System.debug(odd.getId());
System.debug(withId(odd.getId()));
System.debug(withId(new List<Database.SaveResult>{ s }));
try {
  Database.SaveResult bad = (Database.SaveResult) JSON.deserialize('{"success": true, "id": "nope"}', Database.SaveResult.class);
  System.debug(bad.getId());
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
