// `errors` of a SaveResult or an UpsertResult read as a field, as getErrors() does; a result made by JSON.deserialize has them too.
Database.SaveResult failed = (Database.SaveResult) JSON.deserialize('{"success":false,"errors":[{"message": "Could not save...", "statusCode": "FIELD_CUSTOM_VALIDATION_EXCEPTION", "fields": ["Name"]}]}', Database.SaveResult.class);
System.debug('save size ' + failed.errors.size());
System.debug('save message ' + failed.errors.get(0).getMessage());
System.debug('save same ' + (failed.errors.size() == failed.getErrors().size()));
System.debug('save fields ' + failed.getErrors().get(0).getFields());
Database.SaveResult ok = (Database.SaveResult) JSON.deserialize('{"success":true,"id":"001000000000001AAA"}', Database.SaveResult.class);
System.debug('ok size ' + ok.errors.size());
Database.UpsertResult upsertFailed = (Database.UpsertResult) JSON.deserialize('{"success":false,"created":false,"errors":[{"message": "Could not upsert...", "statusCode": "FIELD_CUSTOM_VALIDATION_EXCEPTION", "fields": ["Name"]}]}', Database.UpsertResult.class);
System.debug('upsert message ' + upsertFailed.errors.get(0).getMessage());
Database.SaveResult real = Database.insert(new Account(), false);
System.debug('real size ' + real.errors.size());
System.debug('real code ' + real.errors.get(0).getStatusCode());
Account made = new Account(Name = 'Errors Property');
insert made;
Database.DeleteResult del = Database.delete(made, false);
System.debug('delete size ' + del.errors.size());
