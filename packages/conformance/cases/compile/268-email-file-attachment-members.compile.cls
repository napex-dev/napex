// Messaging.EmailFileAttachment: which members and uses compile, one class each; also the SingleEmailMessage getter of the attachments and the Messaging.Email supertype.
// next class
public class Sb_EfaGetBody {
    void run() {
        Messaging.EmailFileAttachment a = new Messaging.EmailFileAttachment();
        Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
        Blob b = a.getBody();
    }
}
// next class
public class Sb_EfaGetFileName {
    void run() {
        Messaging.EmailFileAttachment a = new Messaging.EmailFileAttachment();
        Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
        String s = a.getFileName();
    }
}
// next class
public class Sb_EfaGetContentType {
    void run() {
        Messaging.EmailFileAttachment a = new Messaging.EmailFileAttachment();
        Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
        String s = a.getContentType();
    }
}
// next class
public class Sb_EfaGetInline {
    void run() {
        Messaging.EmailFileAttachment a = new Messaging.EmailFileAttachment();
        Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
        Boolean b = a.getInline();
    }
}
// next class
public class Sb_EfaGetId {
    void run() {
        Messaging.EmailFileAttachment a = new Messaging.EmailFileAttachment();
        Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
        Id i = a.getId();
    }
}
// next class
public class Sb_EfaAssignId {
    void run() {
        Messaging.EmailFileAttachment a = new Messaging.EmailFileAttachment();
        Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
        a.id = null;
    }
}
// next class
public class Sb_EfaReadProperties {
    void run() {
        Messaging.EmailFileAttachment a = new Messaging.EmailFileAttachment();
        Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
        Object o = a.body; o = a.filename; o = a.contenttype; o = a.id; o = a.inline;
    }
}
// next class
public class Sb_EfaReadMixedCase {
    void run() {
        Messaging.EmailFileAttachment a = new Messaging.EmailFileAttachment();
        Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
        String s = a.fileName + a.ContentType; Boolean b = a.Inline;
    }
}
// next class
public class Sb_EfaGetFileAttachments {
    void run() {
        Messaging.EmailFileAttachment a = new Messaging.EmailFileAttachment();
        Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
        List<Messaging.EmailFileAttachment> l = m.getFileAttachments();
    }
}
// next class
public class Sb_EfaReadFileAttachments {
    void run() {
        Messaging.EmailFileAttachment a = new Messaging.EmailFileAttachment();
        Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
        Object o = m.fileAttachments;
    }
}
// next class
public class Sb_EfaArrayArgument {
    void run() {
        Messaging.EmailFileAttachment a = new Messaging.EmailFileAttachment();
        Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
        m.setFileAttachments(new Messaging.EmailFileAttachment[]{ a });
    }
}
// next class
public class Sb_EfaObjectList {
    void run() {
        Messaging.EmailFileAttachment a = new Messaging.EmailFileAttachment();
        Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
        m.setFileAttachments(new List<Object>{ a });
    }
}
// next class
public class Sb_EfaEmailList {
    void run() {
        Messaging.EmailFileAttachment a = new Messaging.EmailFileAttachment();
        Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
        List<Messaging.Email> l = new List<Messaging.Email>{ m }; Messaging.sendEmail(l, false);
    }
}
