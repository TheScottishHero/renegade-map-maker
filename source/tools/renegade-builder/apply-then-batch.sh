# waits for the running map build, puts in the waiting waterfall and cave spurs (only if tests pass), then runs the batch
cd "$(dirname "$0")"
while powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | % { \$_.CommandLine }" | grep -q "map-task.mjs"; do sleep 60; done
for f in waterfall cave-portal; do
  [ -f $f-next.mjs ] || continue
  cp $f.mjs $f.bak-next-20261208.mjs && cp $f-next.mjs $f.mjs
done
if node --test waterfall.test.mjs cave-dress.test.mjs deep-kinds.test.mjs landmarks.test.mjs in-rock.test.mjs > ../map-system/apply-tests.log 2>&1; then
  rm -f waterfall-next.mjs cave-portal-next.mjs; echo "APPLIED waterfall splash and cave spurs: tests pass"
else
  cp waterfall.bak-next-20261208.mjs waterfall.mjs; cp cave-portal.bak-next-20261208.mjs cave-portal.mjs
  echo "NOT APPLIED: tests failed, see tools/map-system/apply-tests.log"
fi
node batch-lab.mjs run 24
