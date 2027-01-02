// The five methods of BusinessHours, and BusinessHours as an object beside them.
public class Sb_BhMethods {
    static void run(Id hours, String text, Datetime d) {
        Datetime a = BusinessHours.add(hours, d, 1L);
        Datetime z = BusinessHours.addGmt(text, d, 1);
        Long n = BusinessHours.diff(hours, d, d);
        Boolean w = BusinessHours.isWithin(text, d);
        Datetime x = BusinessHours.nextStartDate(hours, d);
        Datetime b = System.BusinessHours.add(hours, d, 1L);
        Datetime c = system.businesshours.NEXTSTARTDATE(hours, d);
        Boolean e = System.BusinessHours.isWithin(null, null);
    }
}
// next class
public class Sb_BhObject {
    static void run() {
        BusinessHours row = [SELECT Id, Name, IsDefault FROM BusinessHours WHERE IsDefault = true];
        List<BusinessHours> rows = new List<BusinessHours>{ row };
        Map<Id, BusinessHours> byId = new Map<Id, BusinessHours>(rows);
        SObjectType type = BusinessHours.SObjectType;
        SObjectType other = BusinessHours.getSObjectType();
        Schema.SObjectField name = BusinessHours.Name;
        Schema.SObjectField start = BusinessHours.fields.MondayStartTime;
        String label = Schema.SObjectType.BusinessHours.getLabel();
        BusinessHours made = new BusinessHours();
        System.BusinessHours sys = row;
        Schema.BusinessHours schemaRow = new Schema.BusinessHours(Name = 'x');
        Time t = row.MondayStartTime;
        Id i = row.Id;
    }
}
// next class
public class Sb_BhSameNameVariable {
    static void run() {
        BusinessHours businessHours = [SELECT Id FROM BusinessHours LIMIT 1];
        Boolean w = BusinessHours.isWithin(businessHours.Id, Datetime.now());
        String s = businessHours.Name;
        Datetime d = businessHours.nextStartDate(businessHours.Id, Datetime.now());
    }
}
// next class
public class Sb_BhArgumentTypes {
    static void aDate(Id h) { BusinessHours.isWithin(h, Date.today()); }
    static void anObjectId(Object h) { BusinessHours.isWithin(h, Datetime.now()); }
    static void anIntegerId() { BusinessHours.isWithin(1, Datetime.now()); }
    static void aRow(BusinessHours h) { BusinessHours.isWithin(h, Datetime.now()); }
    static void fewArguments(Id h) { BusinessHours.isWithin(h); }
    static void manyArguments(Id h) { BusinessHours.nextStartDate(h, Datetime.now(), 1); }
    static void noArguments() { BusinessHours.add(); }
    static void aDecimal(Id h) { BusinessHours.add(h, Datetime.now(), 1.5); }
    static void aDouble(Id h) { Double x = 1; BusinessHours.addGmt(h, Datetime.now(), x); }
    static void aDiffOfThreeKinds(Id h) { BusinessHours.diff(h, Datetime.now(), 1L); }
    static void aDiffInInteger(Id h) { Integer n = BusinessHours.diff(h, Datetime.now(), Datetime.now()); }
    static void anAddInDate(Id h) { Time n = BusinessHours.add(h, Datetime.now(), 1); }
    static void aWithinInString(Id h) { String n = BusinessHours.isWithin(h, Datetime.now()); }
}
// next class
public class Sb_BhUnknownMethods {
    static void onTheClass() { BusinessHours.isOpen(null, null); }
    static void onSystem() { System.BusinessHours.subtract(null, null, 1); }
    static void onARow(BusinessHours h) { h.isWithin(null, Datetime.now()); }
    static void onSchema() { Schema.BusinessHours.isWithin(null, Datetime.now()); }
    static void anInstance() { new BusinessHours().diff(null, null, null); }
    static void aProperty() { Object o = BusinessHours.isWithin; }
}
// next class
public class Sb_BhDate {
    static void run(Id h) { Boolean w = BusinessHours.isWithin(h, Date.today()); }
}
// next class
public class Sb_BhAccountArgument {
    static void run(Account a) { BusinessHours.isWithin(a.Id, Datetime.now()); Datetime d = BusinessHours.add(a.Name, Datetime.now(), 1); }
}
