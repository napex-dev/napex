public class Local {
    public Local() {
        throw new Exc_AppException('ctor');
    }
    public Local(Integer n) {
        this();
    }
}

public class Holder {
    public Integer prop {
        get { throw new Exc_AppException('get'); }
    }
    public Integer other {
        get { return inner(); }
    }
    public Integer inner() {
        throw new Exc_AppException('inner');
    }
}

void scriptMethod() {
    throw new Exc_AppException('script');
}

void outer() {
    scriptMethod();
}

try {
    scriptMethod();
} catch (Exception e) {
    System.debug(e.getStackTraceString());
}
try {
    outer();
} catch (Exception e) {
    System.debug(e.getStackTraceString());
}
try {
    new Local();
} catch (Exception e) {
    System.debug(e.getStackTraceString());
}
try {
    new Local(1);
} catch (Exception e) {
    System.debug(e.getStackTraceString());
}
try {
    Integer x = new Holder().prop;
} catch (Exception e) {
    System.debug(e.getStackTraceString());
}
try {
    Integer x = new Holder().other;
} catch (Exception e) {
    System.debug(e.getStackTraceString());
}
