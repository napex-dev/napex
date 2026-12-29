// Which object's fields a lookup takes: Name's where it is name pointing, save for PermissionSet, and a target's own where it is not (hunt 303).
public class LookupFields303 {
  void m0() { Object o = [SELECT Folder.Name, Folder.Type, Folder.DeveloperName FROM EmailTemplate]; }
  void m1() { Object o = [SELECT Id FROM Dashboard WHERE Folder.DeveloperName != null ORDER BY Folder.DeveloperName]; }
  void m2() { Object o = [SELECT TYPEOF Folder WHEN Folder THEN Id ELSE DeveloperName END FROM EmailTemplate]; }
  void m3() { Object o = [SELECT UserOrGroup.CompanyName FROM GroupMember]; }
  void m4() { Object o = [SELECT TYPEOF UserOrGroup WHEN User THEN Id ELSE CompanyName END FROM GroupMember]; }
  void m5() { Object o = [SELECT CreatedBy.Type, CreatedBy.NameOrAlias FROM AccountHistory]; }
  void m6() { Object o = [SELECT CreatedBy.CompanyName FROM AccountHistory]; }
  void m7() { Object o = [SELECT Owner.CompanyName FROM Lead]; }
  void m8() { Object o = [SELECT Who.DeveloperName FROM Task]; }
  void m9() { Object o = [SELECT TYPEOF What WHEN Account THEN Id ELSE DeveloperName END FROM Task]; }
  void m10() { Object o = [SELECT Parent.Label FROM FieldPermissions]; }
  void m11() { Object o = [SELECT Parent.Nope__x FROM FieldPermissions]; }
}
