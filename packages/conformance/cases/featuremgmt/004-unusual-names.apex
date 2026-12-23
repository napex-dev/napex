List<String> names = new List<String>{ 'Sb-Perm', 'Sb_Perm__c', 'Sb.Perm', 'Sb%Perm', 'Sb;Perm', 'Sb\tPerm', '__x', 'a__b', 'c__Sb_Perm', 'Sb__Perm' };
for (String n : names) {
    System.debug(n + ' ' + FeatureManagement.checkPermission(n));
}
