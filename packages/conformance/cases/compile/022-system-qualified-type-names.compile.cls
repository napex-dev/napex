// Which platform types a class may write with System. in front: as a declared type, a type argument, a cast, a new, a static call and a class literal.
// next class
public class Sb_SysInteger {
    System.Integer value;
}
// next class
public class Sb_SysLong {
    System.Long value;
}
// next class
public class Sb_SysDouble {
    System.Double value;
}
// next class
public class Sb_SysDecimal {
    System.Decimal value;
}
// next class
public class Sb_SysString {
    System.String value;
}
// next class
public class Sb_SysBoolean {
    System.Boolean value;
}
// next class
public class Sb_SysId {
    System.Id value;
}
// next class
public class Sb_SysDate {
    System.Date value;
}
// next class
public class Sb_SysDatetime {
    System.Datetime value;
}
// next class
public class Sb_SysTime {
    System.Time value;
}
// next class
public class Sb_SysBlob {
    System.Blob value;
}
// next class
public class Sb_SysObject {
    System.Object value;
}
// next class
public class Sb_SysSObject {
    System.SObject value;
}
// next class
public class Sb_SysUrl {
    System.Url value;
}
// next class
public class Sb_SysType {
    System.Type value;
}
// next class
public class Sb_SysThrown {
    System.Exception value;
}
// next class
public class Sb_SysListArg {
    List<System.String> value;
}
// next class
public class Sb_SysList {
    System.List<String> value;
}
// next class
public class Sb_SysMap {
    System.Map<String, String> value;
}
// next class
public class Sb_SysSet {
    System.Set<String> value;
}
// next class
public class Sb_SysParam {
    void take(System.Integer value) {}
}
// next class
public class Sb_SysReturn {
    System.String give() {
        return null;
    }
}
// next class
public class Sb_SysCast {
    void take(Object o) {
        String s = (System.String) o;
    }
}
// next class
public class Sb_SysInstanceOf {
    Boolean take(Object o) {
        return o instanceof System.String;
    }
}
// next class
public class Sb_SysNew {
    Object take() {
        return new System.List<String>();
    }
}
// next class
public class Sb_SysStatic {
    Object take() {
        return System.String.valueOf(1) + System.Integer.valueOf('1');
    }
}
// next class
public class Sb_SysLiteral {
    Object take() {
        return System.String.class;
    }
}
