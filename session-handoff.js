(function (scope) {
  // URL fragments never reach the server. Remove credentials before any auth request.
  scope.restoreTimesheetSession = async function (auth, location, history) {
    const params = new URLSearchParams(location.hash.replace(/^#/, ''));
    const hasHandoff = params.has('access_token') || params.has('refresh_token');
    if (hasHandoff) {
      history.replaceState(history.state, '', location.pathname + location.search);
      const access_token = params.get('access_token');
      const refresh_token = params.get('refresh_token');
      if (!access_token || !refresh_token) throw new Error('session_handoff_failed');
      const { data, error } = await auth.setSession({ access_token, refresh_token });
      if (error || !data?.session) throw new Error('session_handoff_failed');
      return data.session;
    }
    const { data, error } = await auth.getSession();
    if (error) throw new Error('session_read_failed');
    return data.session;
  };
})(globalThis);
