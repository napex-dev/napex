// The field sets of standard objects in an org that defines none (SOQL Lib's withFieldSet on Account).
for (String name : new List<String>{ 'Account', 'Contact', 'Case', 'Opportunity', 'Task' }) {
    Schema.DescribeSObjectResult d = Schema.describeSObjects(new List<String>{ name }, SObjectDescribeOptions.DEFERRED)[0];
    System.debug(name + ' ' + d.fieldSets.getMap().size());
    System.debug(name + ' missing ' + (d.fieldSets.getMap().get('FieldSetName') == null));
}
