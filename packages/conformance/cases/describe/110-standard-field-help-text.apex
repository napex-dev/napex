// getInlineHelpText of standard fields: none of the standard objects of a scratch org gives one.
for (Schema.SObjectType t : new List<Schema.SObjectType>{ Account.SObjectType, Contact.SObjectType, Lead.SObjectType, Opportunity.SObjectType, Case.SObjectType, Task.SObjectType, User.SObjectType, Profile.SObjectType, Organization.SObjectType }) {
    Schema.DescribeSObjectResult d = t.getDescribe();
    Integer withHelp = 0;
    for (Schema.SObjectField f : d.fields.getMap().values()) {
        if (f.getDescribe().getInlineHelpText() != null) { withHelp++; }
    }
    System.debug(d.getName() + ' ' + withHelp + ' of ' + (d.fields.getMap().size() > 0));
}
System.debug(User.Username.getDescribe().getInlineHelpText());
System.debug(Account.Name.getDescribe().getInlineHelpText());
