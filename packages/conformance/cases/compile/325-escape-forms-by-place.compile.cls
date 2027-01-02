// Upper case and unicode escapes in queries, searches and plain strings (#346).
public class Sb_PlainNUpper {
    static void run() {
        String s = 'a\Nb';
    }
}
// next class
public class Sb_PlainRUpper {
    static void run() {
        String s = 'a\Rb';
    }
}
// next class
public class Sb_PlainTUpper {
    static void run() {
        String s = 'a\Tb';
    }
}
// next class
public class Sb_PlainBUpper {
    static void run() {
        String s = 'a\Bb';
    }
}
// next class
public class Sb_PlainFUpper {
    static void run() {
        String s = 'a\Fb';
    }
}
// next class
public class Sb_BrUpperRLike {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name LIKE 'a\Rb'];
    }
}
// next class
public class Sb_BrUpperREq {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name = 'a\Rb'];
    }
}
// next class
public class Sb_BrUpperBLike {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name LIKE 'a\Bb'];
    }
}
// next class
public class Sb_BrUpperBEq {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name = 'a\Bb'];
    }
}
// next class
public class Sb_BrUpperFLike {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name LIKE 'a\Fb'];
    }
}
// next class
public class Sb_BrUpperFEq {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name = 'a\Fb'];
    }
}
// next class
public class Sb_BrLowerBLike {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name LIKE 'a\bb'];
    }
}
// next class
public class Sb_BrLowerBEq {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name = 'a\bb'];
    }
}
// next class
public class Sb_BrLowerFLike {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name LIKE 'a\fb'];
    }
}
// next class
public class Sb_BrLowerFEq {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name = 'a\fb'];
    }
}
// next class
public class Sb_BrLowerRLike {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name LIKE 'a\rb'];
    }
}
// next class
public class Sb_BrLowerREq {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name = 'a\rb'];
    }
}
// next class
public class Sb_BrUniUnderLike {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name LIKE 'a\u005C_b'];
    }
}
// next class
public class Sb_BrUniUnderEq {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name = 'a\u005C_b'];
    }
}
// next class
public class Sb_BrUniPercentLike {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name LIKE 'a\u005C%b'];
    }
}
// next class
public class Sb_BrUniPercentEq {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name = 'a\u005C%b'];
    }
}
// next class
public class Sb_BrUniUniLike {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name LIKE 'a\u005C\u005Cb'];
    }
}
// next class
public class Sb_BrUniUniEq {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name = 'a\u005C\u005Cb'];
    }
}
// next class
public class Sb_BrUniBLike {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name LIKE 'a\u005Cb'];
    }
}
// next class
public class Sb_BrUniBEq {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name = 'a\u005Cb'];
    }
}
// next class
public class Sb_BrUniQLike {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name LIKE 'a\u005Cq'];
    }
}
// next class
public class Sb_BrUniQEq {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name = 'a\u005Cq'];
    }
}
// next class
public class Sb_BrUniQuoteLike {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name LIKE 'a\u0027b'];
    }
}
// next class
public class Sb_BrUniQuoteEq {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name = 'a\u0027b'];
    }
}
// next class
public class Sb_BrSlashUniLike {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name LIKE 'a\\u005Cb'];
    }
}
// next class
public class Sb_BrSlashUniEq {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name = 'a\\u005Cb'];
    }
}
// next class
public class Sb_SoUnderLike {
    static void run() {
        Object o = [FIND 'abc' RETURNING Account(Id WHERE Name LIKE 'a\_b')];
    }
}
// next class
public class Sb_SoUnderEq {
    static void run() {
        Object o = [FIND 'abc' RETURNING Account(Id WHERE Name = 'a\_b')];
    }
}
// next class
public class Sb_SoPercentLike {
    static void run() {
        Object o = [FIND 'abc' RETURNING Account(Id WHERE Name LIKE 'a\%b')];
    }
}
// next class
public class Sb_SoPercentEq {
    static void run() {
        Object o = [FIND 'abc' RETURNING Account(Id WHERE Name = 'a\%b')];
    }
}
// next class
public class Sb_SoSlashLike {
    static void run() {
        Object o = [FIND 'abc' RETURNING Account(Id WHERE Name LIKE 'a\\b')];
    }
}
// next class
public class Sb_SoSlashEq {
    static void run() {
        Object o = [FIND 'abc' RETURNING Account(Id WHERE Name = 'a\\b')];
    }
}
// next class
public class Sb_SoUniUnderLike {
    static void run() {
        Object o = [FIND 'abc' RETURNING Account(Id WHERE Name LIKE 'a\u005C_b')];
    }
}
// next class
public class Sb_SoUniUnderEq {
    static void run() {
        Object o = [FIND 'abc' RETURNING Account(Id WHERE Name = 'a\u005C_b')];
    }
}
// next class
public class Sb_SoUpperNLike {
    static void run() {
        Object o = [FIND 'abc' RETURNING Account(Id WHERE Name LIKE 'a\Nb')];
    }
}
// next class
public class Sb_SoUpperNEq {
    static void run() {
        Object o = [FIND 'abc' RETURNING Account(Id WHERE Name = 'a\Nb')];
    }
}
