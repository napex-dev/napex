// The Folder row of a Lightning email template folder (source: a .emailFolder-meta.xml file whose root element is EmailTemplateFolder): its Type, access and read-only flag, and that a query for the classic Type Email does not find it.
for (Folder f : [SELECT DeveloperName, Name, Type, AccessType, IsReadonly, NamespacePrefix FROM Folder WHERE DeveloperName = 'Sb_Lightning']) {
  System.debug(f.DeveloperName + ' [' + f.Name + '] type=' + f.Type + ' access=' + f.AccessType + ' readonly=' + f.IsReadonly + ' ns=' + f.NamespacePrefix);
}
System.debug('as Email ' + [SELECT COUNT() FROM Folder WHERE Type = 'Email' AND DeveloperName = 'Sb_Lightning']);
System.debug('as EmailTemplate ' + [SELECT COUNT() FROM Folder WHERE Type = 'EmailTemplate' AND DeveloperName = 'Sb_Lightning']);
System.debug('the classic public folder ' + [SELECT COUNT() FROM Folder WHERE Type = 'Email' AND (DeveloperName = 'unfiled$public' OR AccessType = 'Public')]);
