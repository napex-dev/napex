Database.SaveResult r = Database.insert(new Contact(), false);
StatusCode c = r.getErrors()[0].getStatusCode();
System.debug('same=' + (c == StatusCode.REQUIRED_FIELD_MISSING));
System.debug('other=' + (c == StatusCode.DUPLICATE_VALUE));
System.debug('name=' + StatusCode.DUPLICATE_VALUE.name());
System.debug('print=' + StatusCode.DUPLICATE_VALUE);
System.debug('equals=' + StatusCode.DUPLICATE_VALUE.equals(StatusCode.DUPLICATE_VALUE));
