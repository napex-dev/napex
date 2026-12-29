// Schema.SoapType has the platform's whole list, in its order.
List<String> names = new List<String>();
for (Schema.SoapType t : Schema.SoapType.values()) { names.add(t.name()); }
System.debug(names.size());
String all = String.join(names, ',');
for (Integer i = 0; i < all.length(); i += 1000) { System.debug(all.mid(i, 1000)); }
System.debug(Schema.SoapType.DECIMAL.ordinal() + ' ' + SoapType.STRING.ordinal() + ' ' + Schema.SoapType.ID.ordinal());
System.debug(Schema.SoapType.valueOf('decimal') == Schema.SoapType.DECIMAL);
System.debug(Account.Name.getDescribe().getSoapType().ordinal());
