for i in $(seq 1 3); do
curl -s -H "User-Agent: hark" -H "Accept: application/vnd.github+json" "https://api.github.com/repos/lavlesh-vaishy/TIT-NEV/actions/runs?per_page=5" | python3 -c "import sys,json;[print(r['id'],r['name'],r['head_sha'][:7],r['status'],r['conclusion']) for r in json.load(sys.stdin)['workflow_runs']]"
echo ---; sleep 35; done
