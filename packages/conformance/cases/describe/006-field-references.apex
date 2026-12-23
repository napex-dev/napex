Schema.DescribeFieldResult parent = Account.ParentId.getDescribe();
System.debug(parent.getRelationshipName());
System.debug(parent.getReferenceTo());
System.debug(parent.getReferenceTo().size());
System.debug(parent.getReferenceTo()[0] == Account.SObjectType);
System.debug(parent.getReferenceTo()[0].getDescribe().getName());
Schema.DescribeFieldResult lookup = Sb_Child__c.Parent__c.getDescribe();
System.debug(lookup.getRelationshipName());
System.debug(lookup.getReferenceTo());
Schema.DescribeFieldResult owner = Sb_Parent__c.OwnerId.getDescribe();
System.debug(owner.getRelationshipName());
System.debug(owner.getReferenceTo().size());
List<String> names = new List<String>();
for (Schema.SObjectType t : owner.getReferenceTo()) names.add(String.valueOf(t));
System.debug(names);
Schema.DescribeFieldResult createdBy = Account.CreatedById.getDescribe();
System.debug(createdBy.getRelationshipName() + ' ' + createdBy.getReferenceTo());
Schema.DescribeFieldResult plain = Account.Name.getDescribe();
System.debug(plain.getRelationshipName());
System.debug(plain.getReferenceTo());
System.debug(plain.getReferenceTo().isEmpty());
System.debug(Account.Id.getDescribe().getRelationshipName());
System.debug(Account.Id.getDescribe().getReferenceTo());
try {
  System.debug(parent.getReferenceTo()[1]);
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
