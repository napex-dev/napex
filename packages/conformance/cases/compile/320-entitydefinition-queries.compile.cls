// What the compiler says to queries of EntityDefinition in brackets that the org may refuse, and to writes of its rows, one a class.
public class Sb_EdAccepted {
    static void run(String name) {
        List<EntityDefinition> rows = [SELECT DurableId, InternalSharingModel, ExternalSharingModel FROM EntityDefinition WHERE QualifiedApiName = :name ORDER BY QualifiedApiName LIMIT 1];
        String s = rows[0].DurableId + rows[0].InternalSharingModel;
        Id i = rows[0].Id;
        SObject so = rows[0];
    }
}
// next class
public class Sb_EdQuery1 {
    static void run() {
        Object o = [SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName = 'Account' OR QualifiedApiName = 'Contact'];
    }
}
// next class
public class Sb_EdQuery2 {
    static void run() {
        Object o = [SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName != 'Account'];
    }
}
// next class
public class Sb_EdQuery3 {
    static void run() {
        Object o = [SELECT COUNT() FROM EntityDefinition];
    }
}
// next class
public class Sb_EdQuery4 {
    static void run() {
        Object o = [SELECT QualifiedApiName, COUNT(Id) FROM EntityDefinition GROUP BY QualifiedApiName];
    }
}
// next class
public class Sb_EdQuery5 {
    static void run() {
        Object o = [SELECT QualifiedApiName FROM EntityDefinition LIMIT 1 OFFSET 1];
    }
}
// next class
public class Sb_EdQuery6 {
    static void run() {
        Object o = [SELECT QualifiedApiName FROM EntityDefinition WHERE Description = 'x'];
    }
}
// next class
public class Sb_EdQuery7 {
    static void run() {
        Object o = [SELECT QualifiedApiName FROM EntityDefinition FOR UPDATE];
    }
}
// next class
public class Sb_Ed_insert {
    static void run(EntityDefinition e) { insert e; }
}
// next class
public class Sb_Ed_update {
    static void run(EntityDefinition e) { update e; }
}
// next class
public class Sb_Ed_delete {
    static void run(EntityDefinition e) { delete e; }
}
// next class
public class Sb_Ed_upsert {
    static void run(EntityDefinition e) { upsert e; }
}
// next class
public class Sb_EdMade {
    static void run() { EntityDefinition e = new EntityDefinition(QualifiedApiName = 'x'); e.Label = 'y'; }
}
