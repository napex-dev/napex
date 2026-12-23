// Saves in system mode from a class that is with sharing, and the same from one that is without (cases tests/Tst_Sharing, Tst_SharingWith): the sharing of the class decides, the running user's permissions are not checked.
public with sharing class Sb_ShRestore {
    public static String brief(Exception e) { return e.getTypeName() + ' ' + e.getMessage().replaceAll('[a-zA-Z0-9]{15,18}', '<id>'); }
    public static String restore(Id id) {
        try { Database.undelete(id, true, AccessLevel.SYSTEM_MODE); return 'ok'; } catch (Exception e) { return brief(e); }
    }
    public static String restoreUser(Id id) {
        try { Database.undelete(id, true, AccessLevel.USER_MODE); return 'ok'; } catch (Exception e) { return brief(e); }
    }
    public static String change(Id id, String field, Object value) {
        SObject s = id.getSObjectType().newSObject(id);
        s.put(field, value);
        try { Database.update(s, AccessLevel.SYSTEM_MODE); return 'ok'; } catch (Exception e) { return brief(e); }
    }
    public static String changeUser(Id id, String field, Object value) {
        SObject s = id.getSObjectType().newSObject(id);
        s.put(field, value);
        try { Database.update(s, AccessLevel.USER_MODE); return 'ok'; } catch (Exception e) { return brief(e); }
    }
    public static Integer count(String sobj) { return Database.query('SELECT Id FROM ' + sobj + ' WITH SYSTEM_MODE').size(); }
    public static Integer countUser(String sobj) { return Database.query('SELECT Id FROM ' + sobj, AccessLevel.USER_MODE).size(); }
}
