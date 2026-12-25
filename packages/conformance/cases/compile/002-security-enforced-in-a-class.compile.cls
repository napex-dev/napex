// WITH SECURITY_ENFORCED in the inline query of a class, by the API version of the class; the other access levels at API 67.
// next class
// apiVersion: 66.0
public class Sb_Enforced66 {
    Integer count() {
        return [SELECT Name FROM Account WITH SECURITY_ENFORCED].size();
    }
}
// next class
// apiVersion: 67.0
public class Sb_Enforced67 {
    Integer count() {
        return [SELECT Name FROM Account WITH SECURITY_ENFORCED].size();
    }
}
// next class
public class Sb_EnforcedCurrent {
    Integer count() {
        return [SELECT Name FROM Account WITH SECURITY_ENFORCED].size();
    }
}
// next class
// apiVersion: 67.0
public class Sb_SystemMode67 {
    Integer count() {
        return [SELECT Name FROM Account WITH SYSTEM_MODE].size();
    }
}
// next class
// apiVersion: 67.0
public class Sb_UserMode67 {
    Integer count() {
        return [SELECT Name FROM Account WITH USER_MODE].size();
    }
}
