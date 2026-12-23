// JSON.serialize of Database.DmlOptions: what the org writes for a fresh options object and for one with settings.
List<String> out = new List<String>();
Database.DmlOptions o = new Database.DmlOptions();
try { out.add('fresh ' + JSON.serialize(o)); } catch (Exception e) { out.add('fresh ' + e.getTypeName() + ' ' + e.getMessage()); }
o.allowFieldTruncation = true;
o.optAllOrNone = false;
try { out.add('set ' + JSON.serialize(o)); } catch (Exception e) { out.add('set ' + e.getTypeName() + ' ' + e.getMessage()); }
o.duplicateRuleHeader.allowSave = true;
try { out.add('pretty ' + JSON.serializePretty(o)); } catch (Exception e) { out.add('pretty ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
