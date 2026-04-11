# 1. 基础镜像（使用Windows Server Core + Python）
FROM python:3.10-windowsservercore-ltsc2022

# 2. （可选）安装必要环境
# RUN pip install --no-cache-dir pandas scipy numpy scikit-learn

# 3. 设置工作目录
WORKDIR C:/app

# 4. 把宿主机当前目录下的所有内容复制到容器的 C:/app 目录下
COPY . C:/app/

# 5. （可选）默认启动命令（启动Python HTTP服务器）
CMD ["python", "-m", "http.server", "80"]
