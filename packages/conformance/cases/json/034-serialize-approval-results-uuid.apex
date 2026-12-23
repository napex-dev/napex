// JSON.serialize of the Approval result types (read back from JSON, as no approval process is needed) and of UUID.
String show(Object o) { return JSON.serialize(o); }
Id acc = '001000000000001AAA';
Approval.LockResult lr = (Approval.LockResult) JSON.deserialize('{"success": true, "id": "' + acc + '"}', Approval.LockResult.class);
System.debug(show(lr));
Approval.LockResult lrf = (Approval.LockResult) JSON.deserialize('{"success": false, "id": "' + acc + '", "errors":[{"message": "boom", "statusCode": "INVALID_ID_FIELD"}]}', Approval.LockResult.class);
System.debug(show(lrf));
Approval.UnlockResult ul = (Approval.UnlockResult) JSON.deserialize('{"success": true, "id": "' + acc + '"}', Approval.UnlockResult.class);
System.debug(show(ul));
Approval.ProcessResult pr = (Approval.ProcessResult) JSON.deserialize('{"success": true, "entityId": "' + acc + '", "instanceId": "04g000000000001AAA", "instanceStatus": "Pending", "newWorkitemIds": ["04i000000000001AAA"]}', Approval.ProcessResult.class);
System.debug(show(pr));
Approval.ProcessResult prf = (Approval.ProcessResult) JSON.deserialize('{"success": false, "errors":[{"message": "boom", "statusCode": "INVALID_ID_FIELD"}]}', Approval.ProcessResult.class);
System.debug(show(prf));
UUID u = UUID.fromString('123e4567-e89b-12d3-a456-426614174000');
System.debug(JSON.serialize(u));
System.debug(JSON.serialize(new List<UUID>{ u }));
System.debug(JSON.serialize(new Map<String, UUID>{ 'k' => u }));
