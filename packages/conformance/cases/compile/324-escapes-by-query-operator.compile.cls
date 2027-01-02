// Which operators of a query in brackets take \_ and \% (#346).
public class Sb_EscQueryNotEquals {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name != 'a\%b'];
    }
}
// next class
public class Sb_EscQueryLess {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name < 'a\_b'];
    }
}
// next class
public class Sb_EscQueryIn {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name IN ('a', 'a\_b')];
    }
}
// next class
public class Sb_EscQueryNotLike {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE (NOT Name LIKE 'a\_b')];
    }
}
// next class
public class Sb_EscQueryLikeAndEquals {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name LIKE 'a\_b' AND Site = 'a\_b'];
    }
}
// next class
public class Sb_EscQueryHaving {
    static void run() {
        Object o = [SELECT Name FROM Account GROUP BY Name HAVING Name LIKE 'a\_b'];
    }
}
// next class
public class Sb_EscQuerySemiJoin {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Id IN (SELECT AccountId FROM Contact WHERE LastName LIKE 'a\_b')];
    }
}
// next class
public class Sb_EscQueryBindText {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name LIKE :('a\_b')];
    }
}
// next class
public class Sb_EscQueryUpperCase {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name LIKE 'a\Nb\Tc'];
    }
}
// next class
public class Sb_EscQueryUnicode {
    static void run() {
        Object o = [SELECT Id FROM Account WHERE Name = 'a\u005Fb'];
    }
}
