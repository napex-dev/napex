# Libraries with source run as Apex; Nebula Logger is a fake

The Beyond the Cloud libraries (SOQL, DML, Async, HTTP Mock, Trigger Lib) are MIT-licensed source, so they run as ordinary Apex, pinned to the versions a project uses. Nebula Logger is often installed as a managed package, so its source is not the code that runs in such an org. It runs as a package stub from its signatures instead (superseded in part by docs/adr/0007: there is no built-in Nebula fake).
