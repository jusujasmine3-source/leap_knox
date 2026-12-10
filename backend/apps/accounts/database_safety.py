def is_local_database_host(host):
    return isinstance(host, str) and host == "127.0.0.1"
