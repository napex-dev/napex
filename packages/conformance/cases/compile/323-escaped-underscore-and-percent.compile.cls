// Where Apex takes \_ and \% in a string: queries, searches and plain strings (#346).
public class Sb_EscUnderscoreString {
    static void run() {
        String s = 'a\_b';
    }
}
// next class
public class Sb_EscUnderscoreTextBlock {
    static void run() {
        String s = '''
            a\_b''';
    }
}
// next class
public class Sb_EscUnderscoreLike {
    static void run() {
        List<Account> a = [SELECT Id FROM Account WHERE Name LIKE 'a\_b'];
    }
}
// next class
public class Sb_EscUnderscoreEquals {
    static void run() {
        List<Account> a = [SELECT Id FROM Account WHERE Name = 'a\_b'];
    }
}
// next class
public class Sb_EscUnderscoreSoslFind {
    static void run() {
        List<List<SObject>> f = [FIND 'ab\_b' IN ALL FIELDS RETURNING Account(Id)];
    }
}
// next class
public class Sb_EscUnderscoreSoslLike {
    static void run() {
        List<List<SObject>> f = [FIND 'abc' RETURNING Account(Id WHERE Name LIKE 'a\_b')];
    }
}
// next class
public class Sb_EscPercentString {
    static void run() {
        String s = 'a\%b';
    }
}
// next class
public class Sb_EscPercentTextBlock {
    static void run() {
        String s = '''
            a\%b''';
    }
}
// next class
public class Sb_EscPercentLike {
    static void run() {
        List<Account> a = [SELECT Id FROM Account WHERE Name LIKE 'a\%b'];
    }
}
// next class
public class Sb_EscPercentEquals {
    static void run() {
        List<Account> a = [SELECT Id FROM Account WHERE Name = 'a\%b'];
    }
}
// next class
public class Sb_EscPercentSoslFind {
    static void run() {
        List<List<SObject>> f = [FIND 'ab\%b' IN ALL FIELDS RETURNING Account(Id)];
    }
}
// next class
public class Sb_EscPercentSoslLike {
    static void run() {
        List<List<SObject>> f = [FIND 'abc' RETURNING Account(Id WHERE Name LIKE 'a\%b')];
    }
}
// next class
public class Sb_EscOtherString {
    static void run() {
        String s = 'a\qb';
    }
}
// next class
public class Sb_EscOtherTextBlock {
    static void run() {
        String s = '''
            a\qb''';
    }
}
// next class
public class Sb_EscOtherLike {
    static void run() {
        List<Account> a = [SELECT Id FROM Account WHERE Name LIKE 'a\qb'];
    }
}
// next class
public class Sb_EscOtherEquals {
    static void run() {
        List<Account> a = [SELECT Id FROM Account WHERE Name = 'a\qb'];
    }
}
// next class
public class Sb_EscOtherSoslFind {
    static void run() {
        List<List<SObject>> f = [FIND 'ab\qb' IN ALL FIELDS RETURNING Account(Id)];
    }
}
// next class
public class Sb_EscOtherSoslLike {
    static void run() {
        List<List<SObject>> f = [FIND 'abc' RETURNING Account(Id WHERE Name LIKE 'a\qb')];
    }
}
