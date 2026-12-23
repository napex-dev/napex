@IsTest
private class Tst_StackTrace {
    public class BoomException extends Exception {}

    static void trace(Exception e) {
        System.assert(false, e.getStackTraceString());
    }

    class Thing {
        Integer n;
        Thing() {
            throw new BoomException('in ctor');
        }
        Thing(Integer x) {
            n = x;
            helper();
        }
        void helper() {
            throw new BoomException('in helper');
        }
    }

    class Holder {
        Integer v;
        Integer prop {
            get { throw new BoomException('in get'); }
            set { throw new BoomException('in set'); }
        }
        Integer other {
            get { return inner(); }
        }
        Integer inner() {
            throw new BoomException('in inner');
        }
    }

    class Initial {
        Integer a = bad();
        Integer bad() {
            throw new BoomException('in field init');
        }
    }

    virtual class Base {
        Base() {
            throw new BoomException('in super ctor');
        }
    }

    class Derived extends Base {
        Derived() {
            super();
        }
    }

    @IsTest
    static void constructorThrows() {
        try { new Thing(); } catch (Exception e) { trace(e); }
    }

    @IsTest
    static void constructorCallsHelper() {
        try { new Thing(1); } catch (Exception e) { trace(e); }
    }

    @IsTest
    static void getterThrows() {
        try { Integer x = new Holder().prop; } catch (Exception e) { trace(e); }
    }

    @IsTest
    static void setterThrows() {
        try { new Holder().prop = 3; } catch (Exception e) { trace(e); }
    }

    @IsTest
    static void getterCallsMethod() {
        try { Integer x = new Holder().other; } catch (Exception e) { trace(e); }
    }

    @IsTest
    static void fieldInitializerThrows() {
        try { new Initial(); } catch (Exception e) { trace(e); }
    }

    @IsTest
    static void superConstructorThrows() {
        try { new Derived(); } catch (Exception e) { trace(e); }
    }

    @IsTest
    static void uncaughtInConstructor() {
        new Thing();
    }

    @IsTest
    static void uncaughtInGetter() {
        Integer x = new Holder().prop;
    }
}
