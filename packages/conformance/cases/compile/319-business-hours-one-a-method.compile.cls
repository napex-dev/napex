// The object BusinessHours and the class System.BusinessHours, one use a class, and unknown methods.
public class Sb_BhSchemaUses {
    static void run() {
        BusinessHours row = [SELECT Id FROM BusinessHours WHERE IsDefault = true];
        List<BusinessHours> rows = new List<BusinessHours>{ row };
        Map<Id, BusinessHours> byId = new Map<Id, BusinessHours>(rows);
        SObjectType type = BusinessHours.SObjectType;
        Schema.SObjectField name = BusinessHours.Name;
        Schema.SObjectField start = BusinessHours.fields.MondayStartTime;
        String label = Schema.SObjectType.BusinessHours.getLabel();
        Schema.BusinessHours schemaRow = new Schema.BusinessHours(Name = 'x');
        BusinessHours made = new BusinessHours();
        Time t = row.MondayStartTime;
        Id i = row.Id;
        SObject so = row;
        Object o = BusinessHours.class;
    }
}
// next class
public class Sb_BhSystemType {
    static void run(BusinessHours row) { System.BusinessHours s = row; }
}
// next class
public class Sb_BhSystemDeclared {
    static void run() { System.BusinessHours s; }
}
// next class
public class Sb_BhSystemNew {
    static void run() { Object o = new System.BusinessHours(); }
}
// next class
public class Sb_BhGetSObjectType {
    static void run() { Object o = BusinessHours.getSObjectType(); }
}
// next class
public class Sb_BhSameNameVariableStatic {
    static void run() {
        BusinessHours businessHours = [SELECT Id FROM BusinessHours LIMIT 1];
        Boolean w = BusinessHours.isWithin(businessHours.Id, Datetime.now());
        Datetime d = businessHours.nextStartDate(businessHours.Id, Datetime.now());
        String s = businessHours.Name;
    }
}
// next class
public class Sb_BhOnARow {
    static void run(BusinessHours h) { h.isWithin(null, Datetime.now()); }
}
// next class
public class Sb_BhOnSchema {
    static void run() { Schema.BusinessHours.isWithin(null, Datetime.now()); }
}
// next class
public class Sb_BhOnInstance {
    static void run() { new BusinessHours().diff(null, null, null); }
}
// next class
public class Sb_BhProperty {
    static void run() { Object o = BusinessHours.isWithin; }
}
// next class
public class Sb_BhNullArguments {
    static void run() {
        BusinessHours.add(null, null, null);
        BusinessHours.addGmt(null, null, null);
        BusinessHours.diff(null, null, null);
        BusinessHours.nextStartDate(null, null);
    }
}
// next class
public class Sb_BhIdForObject {
    static void run(Account a, Object o) { BusinessHours.isWithin(a.Id, Datetime.now()); BusinessHours.isWithin(String.valueOf(o), Datetime.now()); }
}
