// A static resource of the org as a row: its Name, Body, ContentType and the rest of its metadata.
StaticResource r = [SELECT Name, Body, BodyLength, ContentType, CacheControl, Description, NamespacePrefix, CreatedById, CreatedDate FROM StaticResource WHERE Name = 'Sb_Npsp_Text'];
System.debug(r.Name);
System.debug(r.Body.toString());
System.debug(r.BodyLength + ' ' + r.Body.size());
System.debug(r.ContentType);
System.debug(r.CacheControl);
System.debug(r.Description);
System.debug(r.NamespacePrefix);
System.debug((r.CreatedById != null) + ' ' + (r.CreatedDate != null));
System.debug([SELECT COUNT() FROM StaticResource WHERE Name = 'sb_npsp_text']);
