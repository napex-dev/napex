// getTypeName of an inner class named as a system exception, beside the system one.
class LimitException extends Exception {}
class AuraHandledException extends Exception {}
System.debug(new LimitException().getTypeName());
System.debug(new AuraHandledException('x').getTypeName());
System.debug(new System.AuraHandledException('x').getTypeName());
